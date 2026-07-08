import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, Skeleton } from "@ams/ui";
import { formatCurrency } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { BadgeDollarSign, CheckCircle, Clock, TrendingDown } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { financialsApi } from "@/api/financials.api";
import { useScope } from "@/app/scope/ScopeProvider";

const CHART_COLORS = ["#2563eb", "#7c3aed", "#f59e0b", "#10b981", "#ef4444", "#0f766e"];

type StatusAggregate = { total_amount?: number; paid_amount?: number; count?: number };

type FinanceDashboard = {
  invoices?: {
    total_outstanding?: number;
    by_status?: Record<string, StatusAggregate>;
  };
  expenses?: {
    by_status?: Record<string, StatusAggregate>;
    by_category?: Array<{ category?: string; total_amount?: number; count?: number }>;
  };
  revenue_trend?: Array<{ month?: string; label?: string; revenue?: number; collection?: number }>;
  collections_by_week?: Array<{ week?: string; amount?: number }>;
  payments_this_month?: number;
  overdue_invoices?: Array<Record<string, unknown>>;
};

function toAmount(value: unknown) {
  const numericValue = Number(value ?? 0);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function formatAxisValue(value: unknown) {
  const numericValue = Number(value ?? 0);
  const absoluteValue = Math.abs(numericValue);

  if (!Number.isFinite(numericValue) || numericValue === 0) return "₹0";
  if (absoluteValue >= 10000000) return `₹${(absoluteValue / 10000000).toFixed(absoluteValue >= 50000000 ? 0 : 1)}Cr`;
  if (absoluteValue >= 100000) return `₹${(absoluteValue / 100000).toFixed(absoluteValue >= 500000 ? 0 : 1)}L`;
  if (absoluteValue >= 1000) return `₹${(absoluteValue / 1000).toFixed(absoluteValue >= 5000 ? 0 : 1)}K`;
  return `₹${absoluteValue.toLocaleString("en-IN")}`;
}

function getAxisConfig(values: number[]) {
  const maxValue = values.reduce((max, value) => Math.max(max, value), 0);
  const safeMax = Math.max(maxValue, 1000);
  const upperBound = Math.ceil(safeMax * 1.15 / 1000) * 1000;
  const tickStep = upperBound / 5;
  const ticks = Array.from({ length: 6 }, (_, index) => index * tickStep);

  return { domain: [0, upperBound] as [number, number], ticks };
}

export function FinanceDashboardPage() {
  const { queryParams } = useScope();

  const { data: dashboardRaw, isLoading, isError } = useQuery({
    queryKey: ["finance-dashboard", queryParams.society_id ?? "all"],
    queryFn: () => financialsApi.getFinanceDashboard({ society_id: queryParams.society_id }),
    enabled: Boolean(queryParams.society_id),
    retry: false,
  });

  // financialsApi returns the raw axios response; the dashboard body is response.data.
  const dashboard = useMemo<FinanceDashboard>(() => {
    const payload = (dashboardRaw as { data?: FinanceDashboard } | undefined)?.data ?? dashboardRaw;
    return (payload && typeof payload === "object" ? payload : {}) as FinanceDashboard;
  }, [dashboardRaw]);

  const invoicesByStatus = dashboard.invoices?.by_status ?? {};
  const statusRows = Object.values(invoicesByStatus);

  const totalRevenue = statusRows.reduce((sum, row) => sum + toAmount(row?.total_amount), 0);
  const collected = statusRows.reduce((sum, row) => sum + toAmount(row?.paid_amount), 0);
  const pending = toAmount(dashboard.invoices?.total_outstanding);
  const overdue = Number(invoicesByStatus.OVERDUE?.count ?? 0);

  const revenueData = useMemo(
    () =>
      (dashboard.revenue_trend ?? []).map((row) => ({
        month: String(row.label ?? row.month ?? ""),
        revenue: toAmount(row.revenue),
        collection: toAmount(row.collection),
      })),
    [dashboard]
  );

  const collectionData = useMemo(
    () =>
      (dashboard.collections_by_week ?? []).map((row, index) => ({
        week: String(row.week ?? `W${index + 1}`),
        amount: toAmount(row.amount),
      })),
    [dashboard]
  );

  const expenseCategories = useMemo(() => {
    const rows = (dashboard.expenses?.by_category ?? []).filter((row) => toAmount(row.total_amount) > 0);
    if (!rows.length) {
      return [{ name: "No expenses", value: 100, color: "#d1d5db" }];
    }
    return rows.map((row, index) => ({
      name: String(row.category ?? "Other"),
      value: toAmount(row.total_amount),
      color: CHART_COLORS[index % CHART_COLORS.length],
    }));
  }, [dashboard]);

  const revenueAxis = useMemo(() => getAxisConfig(revenueData.flatMap((item) => [item.revenue, item.collection])), [revenueData]);
  const collectionAxis = useMemo(() => getAxisConfig(collectionData.map((item) => item.amount)), [collectionData]);

  const navigate = useNavigate();

  const kpis = [
    { label: "Monthly Revenue", value: formatCurrency(totalRevenue), icon: BadgeDollarSign, color: "bg-blue-100 text-blue-700", onClick: () => navigate('/financials/invoices') },
    { label: "Collected Amount", value: formatCurrency(collected), icon: CheckCircle, color: "bg-green-100 text-green-700", onClick: () => navigate('/financials/payments') },
    { label: "Pending Amount", value: formatCurrency(pending), icon: Clock, color: "bg-amber-100 text-amber-700", onClick: () => navigate('/financials/invoices?status=PENDING') },
    { label: "Overdue Invoices", value: overdue, icon: TrendingDown, color: "bg-red-100 text-red-700", onClick: () => navigate('/financials/invoices?status=OVERDUE') },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Finance / Finance Dashboard</p>
        <h1 className="text-2xl font-bold text-gray-900">Finance Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">Revenue, collections, and expense analytics</p>
      </div>

      {isError ? (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Unable to load finance analytics for the selected scope. Please try another society or refresh the page.
        </Card>
      ) : null}

      {!queryParams.society_id ? (
        <Card className="p-4 text-sm text-gray-500">
          Select a society from the header to view finance analytics.
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="p-5 cursor-pointer hover:bg-gray-50" onClick={kpi.onClick}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{kpi.label}</p>
                {isLoading ? <Skeleton className="mt-2 h-8 w-28" /> : <p className="mt-1 text-2xl font-bold text-gray-900">{kpi.value}</p>}
              </div>
              <div className={`rounded-lg p-3 ${kpi.color}`}><kpi.icon size={22} /></div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-gray-900">Revenue vs Collection</h2>
          <p className="mt-1 text-sm text-gray-500">6-month trend</p>
          <div className="mt-4 h-64">
            {revenueData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="col" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" />
                  <YAxis domain={revenueAxis.domain} ticks={revenueAxis.ticks} tickFormatter={(value) => formatAxisValue(value)} />
                  <Tooltip formatter={(value: number | string) => formatCurrency(Number(value))} />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#2563eb" fill="url(#rev)" strokeWidth={2} />
                  <Area type="monotone" dataKey="collection" name="Collected" stroke="#10b981" fill="url(#col)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-gray-200 text-sm text-gray-500">
                No revenue data available for the selected society.
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-gray-900">Expense Breakdown</h2>
          <p className="mt-1 text-sm text-gray-500">By category</p>
          <div className="mt-4 h-64">
            {expenseCategories.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={expenseCategories} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {expenseCategories.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(value: number | string) => [formatCurrency(Number(value))]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-gray-200 text-sm text-gray-500">
                No expense data available for the selected society.
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-gray-900">Collection Trend (This Month)</h2>
        <p className="mt-1 text-sm text-gray-500">Weekly payment collections</p>
        <div className="mt-4 h-48">
          {collectionData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={collectionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="week" />
                <YAxis domain={collectionAxis.domain} ticks={collectionAxis.ticks} tickFormatter={(value) => formatAxisValue(value)} />
                <Tooltip formatter={(value: number | string) => formatCurrency(Number(value))} />
                <Bar dataKey="amount" name="Collection" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-gray-200 text-sm text-gray-500">
              No collection data available for the selected society.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
