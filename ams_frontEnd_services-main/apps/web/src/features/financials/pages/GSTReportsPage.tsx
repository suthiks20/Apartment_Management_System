import { Card, DataTable } from "@ams/ui";
import { formatCurrency, normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { financialsApi } from "@/api/financials.api";
import { useScope } from "@/app/scope/ScopeProvider";

export function GSTReportsPage() {
  const { queryParams } = useScope();

  const { data: raw } = useQuery({
    queryKey: ["gst-reports", queryParams],
    queryFn: () => financialsApi.getExpenses({ society_id: queryParams.society_id }),
    retry: false,
  });
  const expenses = normalizeList<Record<string, unknown>>(raw?.data ?? raw);

  // Monthly GST is derived from the real expense records for the selected society
  // (grouped by expense month), not a hardcoded series. Shows the most recent 6 months
  // that actually have expense data.
  const monthlyGst = useMemo(() => {
    const byMonth = new Map<string, number>();
    expenses.forEach((e) => {
      const rawDate = String(e.expense_date ?? e.created_at ?? "");
      const date = new Date(rawDate);
      if (!rawDate || Number.isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      byMonth.set(key, (byMonth.get(key) ?? 0) + Number(e.gst_amount ?? 0));
    });
    return [...byMonth.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, gst]) => {
        const [year, month] = key.split("-").map(Number);
        return { month: new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "short" }), gst };
      });
  }, [expenses]);

  const totalGst = monthlyGst.reduce((sum, bucket) => sum + bucket.gst, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Finance / GST Reports</p>
        <h1 className="text-2xl font-bold text-gray-900">GST Reports</h1>
        <p className="mt-1 text-sm text-gray-500">Monthly GST collected on maintenance charges</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-gray-900">GST Collected Monthly</h2>
          <p className="mt-1 text-sm text-gray-500">Tax collected from maintenance invoices</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyGst}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="gst" name="GST Collected" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-gray-900">GST Summary</h2>
          <p className="mt-1 text-sm text-gray-500">6-month aggregate</p>
          <div className="mt-6 space-y-4">
            <div className="rounded-lg bg-blue-50 p-4">
              <p className="text-xs font-semibold uppercase text-blue-600">Total GST Collected (6M)</p>
              <p className="mt-1 text-3xl font-bold text-blue-900">{formatCurrency(totalGst)}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-gray-50 p-3 text-center">
                <p className="text-xs text-gray-500">CGST</p>
                <p className="mt-1 font-bold text-gray-900">{formatCurrency(totalGst / 2)}</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 text-center">
                <p className="text-xs text-gray-500">SGST</p>
                <p className="mt-1 font-bold text-gray-900">{formatCurrency(totalGst / 2)}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <DataTable
        title="Expense Records (GST applicable)"
        rows={expenses}
        columns={[
          { key: "expense_date", header: "DATE" },
          { key: "category", header: "CATEGORY" },
          { key: "description", header: "DESCRIPTION" },
          { key: "vendor", header: "VENDOR" },
          { key: "amount", header: "AMOUNT", render: (row) => <span className="font-semibold">{formatCurrency(Number(row.amount ?? 0))}</span> },
          { key: "gst_amount", header: "GST", render: (row) => <span className="font-semibold text-blue-700">{formatCurrency(Number(row.gst_amount ?? 0))}</span> },
        ]}
      />
    </div>
  );
}
