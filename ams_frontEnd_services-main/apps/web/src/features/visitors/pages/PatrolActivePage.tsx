import { Card, DataTable, Button, Input } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { patrolApi } from "@/api/patrol.api";
import { useScope } from "@/app/scope/ScopeProvider";

export function PatrolActivePage() {
  const navigate = useNavigate();
  const { queryParams } = useScope();
  const [filters, setFilters] = useState({ search: "", guard: "", page: 1 });

  const { data: raw, isLoading, error } = useQuery({
    queryKey: ["patrol-active", queryParams, filters],
    queryFn: () => patrolApi.getHistory({
      society_id: queryParams.society_id,
      status: "ACTIVE",
      guard_id: filters.guard || undefined,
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
      message: apiError?.response?.data?.message || apiError?.response?.data?.error || apiError?.message || "Unable to load active patrols"
    };
  })();

  if (error) {
    console.error("Active patrols API error", errorDetails);
  }

  const exportData = () => {
    if (!patrols || patrols.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = ["Guard Name", "Patrol Route", "Start Time", "Current Location", "Last QR Scan", "Status"];
    const rows = patrols.map((p: Record<string, unknown>) => [
      p.guard_name || "N/A",
      p.route_name || "N/A",
      new Date(p.started_at as string).toLocaleString(),
      "Live",
      "Active",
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
    link.download = `active-patrols-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    toast.success("Exported successfully");
  };

  if (error) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate("/visitors/patrol")} className="h-10 w-10"><ArrowLeft size={16} /></Button>
          <h1 className="text-2xl font-bold">Active Patrols</h1>
        </div>
        <Card className="p-8 text-center">
          <p className="text-red-600 font-medium">Unable to load active patrols</p>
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
            <h1 className="text-2xl font-bold">Active Patrols</h1>
            <p className="text-sm text-gray-500 mt-1">Ongoing patrol sessions</p>
          </div>
        </div>
        <Button variant="secondary" className="px-4" onClick={exportData}><Download size={16} className="mr-2" /> Export</Button>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-center gap-2 border rounded-lg px-3">
            <Search size={16} className="text-gray-400" />
            <Input
              type="text"
              placeholder="Search guard name..."
              value={filters.search}
              onChange={(e) => setFilters({...filters, search: e.target.value, page: 1})}
              className="border-0 outline-none"
            />
          </div>
          <Input
            type="text"
            placeholder="Filter by guard ID..."
            value={filters.guard}
            onChange={(e) => setFilters({...filters, guard: e.target.value, page: 1})}
          />
        </div>
      </Card>

      {patrols.length === 0 && !isLoading ? (
        <Card className="p-8 text-center">
          <p className="text-gray-600 font-medium">No active patrols right now</p>
          <p className="text-sm text-gray-500 mt-1">Patrols will appear here when guards start patrolling</p>
        </Card>
      ) : (
        <DataTable
          title={`Active Patrols (${pagination.total || 0} total)`}
          rows={patrols}
          isLoading={isLoading}
          columns={[
            { key: "guard_name", header: "GUARD NAME" },
            { key: "route_name", header: "PATROL ROUTE", render: (r) => String(r.route_name ?? "N/A") },
            {
              key: "started_at",
              header: "START TIME",
              render: (r) => new Date(String(r.started_at ?? "")).toLocaleString()
            },
            { key: "id", header: "CURRENT LOCATION", render: () => "Live" },
            { key: "updated_at", header: "LAST QR SCAN", render: (r) => new Date(String(r.updated_at ?? "")).toLocaleTimeString() },
            {
              key: "patrol_status",
              header: "STATUS",
              render: (r) => (
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                  {String(r.patrol_status ?? "N/A")}
                </span>
              )
            },
          ]}
        />
      )}
    </div>
  );
}
