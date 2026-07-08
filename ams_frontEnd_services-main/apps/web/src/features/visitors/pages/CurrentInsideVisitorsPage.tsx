import { Button, DataTable, StatusBadge } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { visitorsApi } from "@/api/visitors.api";
import { useScope } from "@/app/scope/ScopeProvider";
import { Pagination } from "../../shared/components/Pagination";

const TYPE_COLORS: Record<string, string> = {
  WALK_IN:      "bg-blue-100 text-blue-700",
  PRE_APPROVED: "bg-purple-100 text-purple-700",
  RECURRING:    "bg-green-100 text-green-700",
  DELIVERY:     "bg-amber-100 text-amber-700",
  VENDOR:       "bg-gray-100 text-gray-700",
  STAFF:        "bg-teal-100 text-teal-700",
};

function CheckOutButton({ id, societyId }: { id: string; societyId?: number }) {
  const qc = useQueryClient();
  const mut = useMutation({
    mutationFn: () => visitorsApi.checkOut(id, societyId ? { society_id: societyId } : undefined),
    onSuccess: () => {
      toast.success("Visitor checked out");
      qc.invalidateQueries({ queryKey: ["visitors-current-inside"] });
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

export function CurrentInsideVisitorsPage() {
  const { queryParams } = useScope();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: raw, isLoading } = useQuery({
    queryKey: ["visitors-current-inside", queryParams, page, pageSize],
    queryFn: () => visitorsApi.getAll({
      ...queryParams,
      status: "CHECKED_IN",
      page,
      page_size: pageSize,
    }),
    retry: false,
  });

  const rows = normalizeList<Record<string, unknown>>(
    (raw as any)?.data?.data?.data ?? (raw as any)?.data?.data ?? raw?.data ?? raw
  );

  // Calculate duration inside for each visitor
  const rowsWithDuration = rows.map((row) => ({
    ...row,
    duration_inside: calculateDuration(String(row.check_in_at ?? "")),
  }));
  const pagination = (raw as any)?.data?.data?.meta?.pagination ?? (raw as any)?.data?.data?.pagination ?? (raw as any)?.data?.meta?.pagination ?? (raw as any)?.meta?.pagination ?? { total: rows.length };
  const totalRows = Number(pagination.total ?? rows.length);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Visitor & Security / Currently Inside</p>
          <h1 className="text-2xl font-bold text-gray-900">Currently Inside</h1>
          <p className="mt-1 text-sm text-gray-500">{totalRows} visitors currently checked in</p>
        </div>
      </div>

      {/* Table */}
      <DataTable
        title="Currently Inside"
        rows={rowsWithDuration}
        isLoading={isLoading}
        columns={[
          { key: "visitor_name", header: "VISITOR NAME" },
          {
            key: "visitor_type", header: "VISITOR TYPE",
            render: (row) => (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPE_COLORS[String(row.visitor_type ?? "")] ?? "bg-gray-100 text-gray-700"}`}>
                {String(row.visitor_type ?? "-")}
              </span>
            )
          },
          { key: "unit_number", header: "UNIT" },
          { key: "check_in_at", header: "CHECK-IN TIME" },
          {
            key: "duration_inside",
            header: "DURATION INSIDE",
            render: (row) => <span>{String(row.duration_inside ?? "—")}</span>
          },
          {
            key: "status",
            header: "STATUS",
            render: (row) => <StatusBadge value={row.status} />,
          },
          {
            key: "actions",
            header: "ACTIONS",
            render: (row) => <CheckOutButton id={String(row.id)} societyId={queryParams.society_id} />,
          },
        ]}
      />

      <Pagination
        page={page}
        pageSize={pageSize}
        total={totalRows}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        itemLabel="visitors"
      />
    </div>
  );
}

// Helper function to calculate duration
function calculateDuration(checkInStr: string): string {
  if (!checkInStr) return "—";
  try {
    const checkInTime = new Date(checkInStr).getTime();
    const now = Date.now();
    const diffMs = now - checkInTime;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  } catch {
    return "—";
  }
}
