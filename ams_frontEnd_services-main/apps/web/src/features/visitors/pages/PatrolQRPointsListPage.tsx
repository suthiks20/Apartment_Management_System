import { Card, DataTable, Skeleton, Button, Input, Select } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, Search, Sliders } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { patrolApi } from "@/api/patrol.api";
import { useScope } from "@/app/scope/ScopeProvider";
import { Pagination } from "../../shared/components/Pagination";

export function PatrolQRPointsListPage() {
  const navigate = useNavigate();
  const { queryParams } = useScope();
  const qc = useQueryClient();
  const [filters, setFilters] = useState({ search: "", status: "all", block: "" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: raw, isLoading, error } = useQuery({
    queryKey: ["patrol-qr-points-list", queryParams, filters, page, pageSize],
    queryFn: () => patrolApi.getQrPoints({
      society_id: queryParams.society_id,
      search: filters.search || undefined,
      is_active: filters.status === "active" ? true : filters.status === "inactive" ? false : undefined,
      block_name: filters.block || undefined,
      page,
      page_size: pageSize
    }),
    retry: false,
  });

  const data = (raw as any)?.data?.data ?? raw as any;
  const points = normalizeList<Record<string, unknown>>(data?.data ?? data);
  const pagination = (data as any)?.meta?.pagination ?? (data as any)?.pagination ?? { currentPage: 1, perPage: pageSize, total: points.length };
  const totalRows = Number(pagination.total ?? points.length);

  const exportData = () => {
    if (!points || points.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = ["QR Point ID", "Label", "Block", "Floor", "Location", "Assigned Route", "Status", "Created Date"];
    const rows = points.map((p: Record<string, unknown>) => [
      p.id,
      p.label,
      p.block_name,
      p.floor_number,
      `${p.latitude},${p.longitude}`,
      p.route_name || "N/A",
      p.is_active ? "Active" : "Inactive",
      new Date(p.created_at as string).toLocaleDateString(),
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((r: unknown[]) => r.map((cell: unknown) => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `qr-points-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    toast.success("Exported successfully");
  };

  if (error) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate("/visitors/patrol")} className="h-10 w-10"><ArrowLeft size={16} /></Button>
          <h1 className="text-2xl font-bold">QR Points</h1>
        </div>
        <Card className="p-8 text-center">
          <p className="text-red-600 font-medium">Failed to load QR points</p>
          <p className="text-sm text-gray-500 mt-1">Please try again later</p>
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
            <h1 className="text-2xl font-bold">QR Checkpoints</h1>
          </div>
        </div>
        <Button variant="secondary" className="px-4" onClick={exportData}><Download size={16} className="mr-2" /> Export CSV</Button>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="flex items-center gap-2 border rounded-lg px-3">
            <Search size={16} className="text-gray-400" />
            <Input
              type="text"
              placeholder="Search QR point..."
              value={filters.search}
              onChange={(e) => { setFilters({...filters, search: e.target.value}); setPage(1); }}
              className="border-0 outline-none"
            />
          </div>
          <Select
            value={filters.status}
            onChange={(e) => { setFilters({...filters, status: e.target.value}); setPage(1); }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Input
            type="text"
            placeholder="Filter by block..."
            value={filters.block}
            onChange={(e) => { setFilters({...filters, block: e.target.value}); setPage(1); }}
          />
        </div>
      </Card>

      <DataTable
        title={`QR Points (${totalRows} total)`}
        rows={isLoading ? [] : points}
        isLoading={isLoading}
        columns={[
          { key: "label", header: "QR POINT NAME" },
          { key: "id", header: "QR POINT ID" },
          { key: "block_name", header: "BLOCK" },
          { key: "floor_number", header: "FLOOR" },
          {
            key: "location",
            header: "LOCATION",
            render: (r) => r.latitude && r.longitude ? `${r.latitude}, ${r.longitude}` : "N/A"
          },
          { key: "route_name", header: "ASSIGNED ROUTE", render: (r) => r.route_name || "N/A" },
          {
            key: "is_active",
            header: "STATUS",
            render: (r) => (
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${r.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                {r.is_active ? "Active" : "Inactive"}
              </span>
            )
          },
          {
            key: "created_at",
            header: "CREATED DATE",
            render: (r) => new Date(r.created_at as string).toLocaleDateString()
          },
        ]}
      />
      <Pagination
        page={page}
        pageSize={pageSize}
        total={totalRows}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        itemLabel="QR points"
      />
    </div>
  );
}
