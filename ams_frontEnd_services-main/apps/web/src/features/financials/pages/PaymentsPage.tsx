import { Card, DataTable, Skeleton, StatusBadge } from "@ams/ui";
import { formatCurrency, normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, DollarSign, RefreshCw } from "lucide-react";
import { useState } from "react";
import { financialsApi } from "@/api/financials.api";
import { useScope } from "@/app/scope/ScopeProvider";
import { Pagination } from "../../shared/components/Pagination";


export function PaymentsPage() {
  const { queryParams } = useScope();
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: raw, isLoading } = useQuery({
    queryKey: ["payments", queryParams],
    queryFn: () => financialsApi.getPayments({ society_id: queryParams.society_id, page: 1, pageSize: 99999 }),
    retry: false,
  });

  const rows = normalizeList<Record<string, unknown>>(raw?.data ?? raw);
  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);

  const totalReceived = rows.reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
  const onlineCount = rows.filter((row) => ["UPI", "NEFT", "ONLINE"].includes(String(row.payment_mode ?? "").toUpperCase())).length;
  const reconciledCount = rows.filter((row) => ["RECONCILED", "PAID"].includes(String(row.status ?? "").toUpperCase())).length;

  const stats = [
    { label: "Total Received", value: formatCurrency(totalReceived), icon: DollarSign, color: "bg-green-100 text-green-700" },
    { label: "Online Payments", value: onlineCount, icon: CreditCard, color: "bg-blue-100 text-blue-700" },
    { label: "Reconciled", value: reconciledCount, icon: RefreshCw, color: "bg-purple-100 text-purple-700" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Finance / Payments</p>
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <p className="mt-1 text-sm text-gray-500">Payment collection register</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{s.label}</p>
                {isLoading ? <Skeleton className="mt-2 h-8 w-20" /> : <p className="mt-1 text-2xl font-bold text-gray-900">{s.value}</p>}
              </div>
              <div className={`rounded-lg p-3 ${s.color}`}><s.icon size={22} /></div>
            </div>
          </Card>
        ))}
      </div>

      <DataTable
        title="Payment Register"
        rows={pagedRows}
        isLoading={isLoading}
        columns={[
          { key: "payment_number", header: "PAYMENT #", render: (row) => <span className="font-mono text-xs font-medium">{String(row.payment_number ?? `PAY-${String(row.id).padStart(3, "0")}`)}</span> },
          { key: "payment_date", header: "DATE" },
          { key: "resident_name", header: "RESIDENT" },
          { key: "unit_number", header: "UNIT" },
          { key: "invoice_number", header: "INVOICE #", render: (row) => <span className="font-mono text-xs text-blue-700">{String(row.invoice_number ?? "-")}</span> },
          { key: "payment_mode", header: "MODE" },
          { key: "amount", header: "AMOUNT", render: (row) => <span className="font-semibold text-green-700">{formatCurrency(Number(row.amount ?? row.paid_amount ?? 0))}</span> },
          { key: "status", header: "STATUS", render: (row) => <StatusBadge value={row.status} /> },
        ]}
      />
      {rows.length > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          itemLabel="payments"
        />
      )}
    </div>
  );
}
