import { Card, DataTable, Skeleton, StatusBadge } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Package, Shield, Users } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useNavigate } from "react-router-dom";
import { useMemo } from "react";
import { visitorsApi } from "@/api/visitors.api";
import { useScope } from "@/app/scope/ScopeProvider";

const STATUS_COLORS: Record<string, string> = {
  CHECKED_IN: "#10b981",    // green
  CHECKED_OUT: "#6b7280",   // gray
  PENDING: "#f59e0b",       // amber
  REJECTED: "#ef4444",      // red
};

const STATUS_LABELS: Record<string, string> = {
  CHECKED_IN: "Checked In",
  CHECKED_OUT: "Checked Out",
  PENDING: "Pending",
  REJECTED: "Rejected",
};

export function SecurityDashboardPage() {
  const { queryParams } = useScope();
  const navigate = useNavigate();

  const { data: raw, isLoading: visitorsLoading } = useQuery({
    queryKey: ["visitors-security", queryParams],
    queryFn: () => visitorsApi.getAll({ ...queryParams, page: 1, page_size: 99999 }),
    retry: false,
  });

  const { data: dashRaw, isLoading: dashboardLoading } = useQuery({
    queryKey: ["visitors-dashboard", queryParams],
    queryFn: () => visitorsApi.getDashboard({ society_id: queryParams.society_id }),
    // Only run the query if society_id is available
    enabled: !!queryParams.society_id,
    retry: false,
  });

  const dashCounts = (dashRaw as any)?.data?.data?.counts ?? {};
  const visitors = normalizeList<Record<string, unknown>>(
    (raw as any)?.data?.data?.data ?? (raw as any)?.data?.data ?? raw?.data ?? raw
  );
  const liveVisitors = visitors.filter((v) => String(v.status ?? "").toUpperCase() === "CHECKED_IN").slice(0, 8);

  // Calculate visitor status distribution for the donut chart.
  const visitorStatusData = useMemo(() => {
    const statuses = {
      CHECKED_IN: 0,
      CHECKED_OUT: 0,
      PENDING: 0,
      REJECTED: 0,
    };

    visitors.forEach((v) => {
      const status = String(v.status ?? "").toUpperCase();
      if (status in statuses) {
        statuses[status as keyof typeof statuses]++;
      }
    });

    const total = Object.values(statuses).reduce((a, b) => a + b, 0);

    return Object.entries(statuses).map(([name, value]) => ({
      name,
      label: STATUS_LABELS[name] ?? name,
      value,
      percentage: total > 0 ? ((value / total) * 100).toFixed(1) : "0.0",
    }));
  }, [visitors]);

  const visitorStatusTotal = useMemo(
    () => visitorStatusData.reduce((total, item) => total + item.value, 0),
    [visitorStatusData]
  );

  const cardDefinitions = [
    {
      key: "today",
      label: "Today's Visitors",
      value: dashCounts.today_visitor_count ?? visitors.length,
      icon: Users,
      color: "bg-blue-100 text-blue-700",
      path: "/visitors/today",
    },
    {
      key: "inside",
      label: "Currently Inside",
      value: dashCounts.active_visitors ?? liveVisitors.length,
      icon: Shield,
      color: "bg-green-100 text-green-700",
      path: "/visitors/current-inside",
    },
    {
      key: "delivery",
      // Backend counts all RECEIVED (not yet handed over) deliveries, not just today's.
      label: "Pending Deliveries",
      value: dashCounts.delivery_pending_count ?? 0,
      icon: Package,
      color: "bg-amber-100 text-amber-700",
      path: "/visitors/deliveries",
    },
    {
      key: "sos",
      label: "SOS Alerts",
      value: dashCounts.active_sos_count ?? 0,
      icon: AlertTriangle,
      color: "bg-red-100 text-red-700",
      path: "/visitors/sos",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Visitor & Security / Security Dashboard</p>
        <h1 className="text-2xl font-bold text-gray-900">Security Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">Live gate monitoring and security operations</p>
      </div>

      {/* Show message when no society is selected */}
      {!queryParams.society_id && (
        <Card className="p-8 text-center">
          <Shield className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No Society Selected</h3>
          <p className="mt-2 text-sm text-gray-500">
            Please select a society from the header to view the security dashboard.
          </p>
        </Card>
      )}

      {queryParams.society_id && (
      <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cardDefinitions.map((card) => (
          <Card key={card.key} className="p-5">
            <button
              type="button"
              onClick={() => {
                if (card.path) {
                  navigate(card.path);
                }
              }}
              className="w-full text-left"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{card.label}</p>
                  {visitorsLoading || dashboardLoading
                    ? <Skeleton className="mt-2 h-8 w-16" />
                    : <p className="mt-1 text-3xl font-bold text-gray-900">{card.value}</p>}
                </div>
                <div className={`rounded-lg p-3 ${card.color}`}><card.icon size={22} /></div>
              </div>
            </button>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <>
          <DataTable
            title="Live Visitors"
            rows={liveVisitors}
            isLoading={visitorsLoading}
            columns={[
              { key: "visitor_name", header: "VISITOR" },
              { key: "visitor_type", header: "TYPE" },
              { key: "unit_number", header: "UNIT" },
              { key: "check_in_at", header: "CHECK-IN" },
              { key: "status", header: "STATUS", render: (row) => <StatusBadge value={row.status} /> },
            ]}
          />
          <Card className="p-5">
          <h2 className="text-base font-semibold text-gray-900">Visitor Status Distribution</h2>
          <p className="mt-1 text-sm text-gray-500">Real-time visitor check-in status</p>
          <div className="mt-4 h-72 sm:h-80">
            {visitorsLoading ? (
              <div className="flex items-center justify-center h-full">
                <Skeleton className="w-full h-full rounded-lg" />
              </div>
            ) : visitorStatusData.every(d => d.value === 0) ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-sm text-gray-400">No security activity available</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={visitorStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius="62%"
                    outerRadius="86%"
                    paddingAngle={4}
                    cornerRadius={10}
                    dataKey="value"
                    nameKey="label"
                    stroke="#ffffff"
                    strokeWidth={4}
                    isAnimationActive
                  >
                    {visitorStatusData.map((entry) => (
                      <Cell key={`cell-${entry.name}`} fill={STATUS_COLORS[entry.name] || "#8884d8"} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, _name, item) => {
                      const payload = item?.payload as { percentage?: string } | undefined;
                      return [`${value} Visitors (${payload?.percentage ?? "0.0"}%)`, "Count"];
                    }}
                    labelFormatter={(label) => String(label)}
                    cursor={{ fill: "transparent" }}
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "10px",
                      boxShadow: "0 12px 30px rgba(15, 23, 42, 0.12)",
                      color: "#111827",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          {!visitorsLoading && visitorStatusData.some(d => d.value > 0) && (
            <div className="mt-5 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              {visitorStatusData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 rounded-md border border-gray-100 bg-gray-50 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <div
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: STATUS_COLORS[item.name] }}
                    />
                    <span className="truncate font-medium text-gray-700">{item.label}</span>
                  </div>
                  <span className="shrink-0 text-gray-500">({item.value})</span>
                </div>
              ))}
            </div>
          )}
          {!visitorsLoading && visitorStatusTotal > 0 && (
            <p className="mt-3 text-center text-xs text-gray-400">{visitorStatusTotal} visitors tracked</p>
          )}
        </Card>
        </>
      </div>
      </>
      )}
    </div>
  );
}
