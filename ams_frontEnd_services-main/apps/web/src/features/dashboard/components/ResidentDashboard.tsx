import { dashboardApi, type ResidentViewData } from "@/app/api/client";
import { financialsApi } from "@/api/financials.api";
import { QK } from "@/lib/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Bell,
  Building,
  Calendar,
  ClipboardList,
  Home,
  Loader2,
  Mail,
  Phone,
  QrCode,
  User,
  Users,
} from "lucide-react";

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
        <Icon size={14} className="text-slate-500 dark:text-slate-400" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400 dark:text-slate-500">{label}</p>
        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{value}</p>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-gray-900">
      <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {title}
      </p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function QuickActions({ items }: { items: Array<{ to: string; label: string; icon: React.ElementType }> }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-4 text-center shadow-sm active:scale-[0.98] dark:border-slate-800 dark:bg-gray-900"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/30">
            <Icon size={16} className="text-blue-600 dark:text-blue-400" />
          </div>
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{label}</span>
        </Link>
      ))}
    </div>
  );
}

function DuesBadge({ status }: { status: "PAID" | "PENDING" | "OVERDUE" | "NONE" }) {
  const styles: Record<string, string> = {
    PAID: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    OVERDUE: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    NONE: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  };
  const dot: Record<string, string> = {
    PAID: "bg-green-500",
    PENDING: "bg-amber-500",
    OVERDUE: "bg-red-500",
    NONE: "bg-slate-400",
  };
  const label = status === "NONE" ? "No dues on record" : status;
  return (
    <div className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${styles[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot[status]}`} />
      {label}
    </div>
  );
}

function formatDate(d?: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatRent(amount?: number | null) {
  if (amount == null) return null;
  return `₹${Number(amount).toLocaleString("en-IN")} / month`;
}

function currentDuesStatus(invoices: Array<Record<string, unknown>>): "PAID" | "PENDING" | "OVERDUE" | "NONE" {
  if (!invoices.length) return "NONE";
  const thisMonth = new Date().toISOString().slice(0, 7);
  const relevant = invoices.filter((inv) => String(inv.billing_period ?? "").startsWith(thisMonth)) ;
  const pool = relevant.length ? relevant : invoices;
  if (pool.some((inv) => String(inv.status).toUpperCase() === "OVERDUE")) return "OVERDUE";
  if (pool.some((inv) => String(inv.status).toUpperCase() === "PENDING")) return "PENDING";
  if (pool.every((inv) => String(inv.status).toUpperCase() === "PAID")) return "PAID";
  return "PENDING";
}

// ── Society-wide, read-only quick links shown to every resident ────────────
const COMMUNITY_ACTIONS = [
  { to: "/complaints/new", label: "Raise Complaint", icon: ClipboardList },
  { to: "/complaints", label: "Track Complaints", icon: ClipboardList },
  { to: "/residents/qr-pass", label: "Visitor Pass", icon: QrCode },
  { to: "/notices", label: "Notices", icon: Bell },
];

// ── Owner Active view ────────────────────────────────────────────────────────
function OwnerActiveView({ data }: { data: ResidentViewData }) {
  const { resident, unit } = data;
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-3 pb-8">
      <div className="sticky top-0 z-10 -mx-4 border-b border-slate-100 bg-white/90 px-4 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-gray-950/90">
        <h1 className="text-base font-bold text-slate-900 dark:text-slate-50">My Home</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Unit {unit.unit_number ?? '—'}{unit.block_name ? ` · ${unit.block_name}` : ''}
        </p>
      </div>

      <QuickActions items={COMMUNITY_ACTIONS} />

      <Card title="My Profile">
        <InfoRow icon={User}     label="Name"   value={resident.full_name} />
        <InfoRow icon={Mail}     label="Email"  value={resident.email} />
        <InfoRow icon={Phone}    label="Mobile" value={resident.mobile_primary} />
        <InfoRow icon={Calendar} label="Move-in Date" value={formatDate(resident.move_in_date)} />
      </Card>

      <Card title="My Unit">
        <InfoRow icon={Home}     label="Unit Number" value={unit.unit_number} />
        <InfoRow icon={Building} label="Block"       value={unit.block_name} />
        <InfoRow icon={Home}     label="Type"        value={unit.unit_type} />
        <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          Owner Occupied
        </div>
      </Card>
    </div>
  );
}

// ── Owner Rented-Out view ────────────────────────────────────────────────────
function OwnerRentedOutView({ data }: { data: ResidentViewData }) {
  const { resident, unit, tenant, lease } = data;

  const invoicesQuery = useQuery({
    queryKey: ["dashboard", "tenant-dues", unit.unit_id],
    queryFn: () => financialsApi.getAllInvoices({ unit_id: unit.unit_id }),
    enabled: Boolean(unit.unit_id),
    staleTime: 60_000,
  });

  const duesStatus = currentDuesStatus((invoicesQuery.data ?? []) as Array<Record<string, unknown>>);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-3 pb-8">
      <div className="sticky top-0 z-10 -mx-4 border-b border-slate-100 bg-white/90 px-4 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-gray-950/90">
        <h1 className="text-base font-bold text-slate-900 dark:text-slate-50">My Unit (Rented Out)</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Unit {unit.unit_number ?? '—'}{unit.block_name ? ` · ${unit.block_name}` : ''} · Currently occupied by tenant
        </p>
      </div>

      <QuickActions items={COMMUNITY_ACTIONS} />

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800/40 dark:bg-amber-900/20 dark:text-amber-300">
        Your unit is currently rented out. The details below show the tenant currently occupying your unit.
      </div>

      <Card title="My Profile">
        <InfoRow icon={User}     label="Name"   value={resident.full_name} />
        <InfoRow icon={Mail}     label="Email"  value={resident.email} />
        <InfoRow icon={Phone}    label="Mobile" value={resident.mobile_primary} />
      </Card>

      <Card title="My Unit">
        <InfoRow icon={Home}     label="Unit Number" value={unit.unit_number} />
        <InfoRow icon={Building} label="Block"       value={unit.block_name} />
        <InfoRow icon={Home}     label="Type"        value={unit.unit_type} />
        <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Tenant Occupied
        </div>
      </Card>

      {tenant && (
        <Card title="Tenant & Finance">
          <InfoRow icon={User}     label="Tenant Name"   value={tenant.full_name} />
          <InfoRow icon={Mail}     label="Email"         value={tenant.email} />
          <InfoRow icon={Phone}    label="Mobile"        value={tenant.mobile_primary} />
          <InfoRow icon={Calendar} label="Move-in Date"  value={formatDate(tenant.move_in_date)} />
          {lease && (
            <>
              <InfoRow icon={Calendar} label="Lease Start"      value={formatDate(lease.lease_start)} />
              <InfoRow icon={Calendar} label="Lease End"        value={lease.lease_end ? formatDate(lease.lease_end) : 'Open-ended'} />
              <InfoRow icon={Home}     label="Monthly Rent"     value={formatRent(lease.monthly_rent)} />
              <InfoRow icon={Home}     label="Security Deposit" value={lease.security_deposit ? `₹${Number(lease.security_deposit).toLocaleString('en-IN')}` : null} />
            </>
          )}
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500">This Month's Dues</p>
            {invoicesQuery.isLoading ? (
              <p className="mt-1 text-xs text-slate-400">Checking...</p>
            ) : (
              <DuesBadge status={duesStatus} />
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

// ── Tenant view ──────────────────────────────────────────────────────────────
function TenantView({ data }: { data: ResidentViewData }) {
  const { resident, unit, owner, lease } = data;

  const invoicesQuery = useQuery({
    queryKey: ["dashboard", "my-invoices", resident.resident_id],
    queryFn: () => financialsApi.getAllInvoices({ resident_id: resident.resident_id }),
    enabled: Boolean(resident.resident_id),
    staleTime: 60_000,
  });

  const pendingInvoices = ((invoicesQuery.data ?? []) as Array<Record<string, unknown>>).filter(
    (inv) => String(inv.status).toUpperCase() !== "PAID"
  );

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-3 pb-8">
      <div className="sticky top-0 z-10 -mx-4 border-b border-slate-100 bg-white/90 px-4 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-gray-950/90">
        <h1 className="text-base font-bold text-slate-900 dark:text-slate-50">My Home</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Unit {unit.unit_number ?? '—'}{unit.block_name ? ` · ${unit.block_name}` : ''}
        </p>
      </div>

      <QuickActions items={COMMUNITY_ACTIONS} />

      <Card title="My Profile">
        <InfoRow icon={User}     label="Name"   value={resident.full_name} />
        <InfoRow icon={Mail}     label="Email"  value={resident.email} />
        <InfoRow icon={Phone}    label="Mobile" value={resident.mobile_primary} />
        <InfoRow icon={Calendar} label="Move-in Date" value={formatDate(resident.move_in_date)} />
      </Card>

      <Card title="My Unit">
        <InfoRow icon={Home}     label="Unit Number" value={unit.unit_number} />
        <InfoRow icon={Building} label="Block"       value={unit.block_name} />
        <InfoRow icon={Home}     label="Type"        value={unit.unit_type} />
      </Card>

      {owner && (
        <Card title="My Owner">
          <InfoRow icon={Users} label="Name"   value={owner.full_name} />
          <InfoRow icon={Mail}  label="Email"  value={owner.email} />
          <InfoRow icon={Phone} label="Mobile" value={owner.mobile_primary} />
        </Card>
      )}

      {lease && (
        <Card title="My Lease">
          <InfoRow icon={Calendar} label="Lease Start"      value={formatDate(lease.lease_start)} />
          <InfoRow icon={Calendar} label="Lease End"        value={lease.lease_end ? formatDate(lease.lease_end) : 'Open-ended'} />
          <InfoRow icon={Home}     label="Monthly Rent"     value={formatRent(lease.monthly_rent)} />
          <InfoRow icon={Home}     label="Security Deposit" value={lease.security_deposit ? `₹${Number(lease.security_deposit).toLocaleString('en-IN')}` : null} />
        </Card>
      )}

      <Card title="My Pending Payments">
        {invoicesQuery.isLoading ? (
          <p className="text-xs text-slate-400">Loading...</p>
        ) : pendingInvoices.length === 0 ? (
          <p className="text-xs text-slate-400">No pending dues. You're all caught up.</p>
        ) : (
          pendingInvoices.map((inv) => (
            <div key={String(inv.id)} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 last:pb-0 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{String(inv.billing_period ?? inv.invoice_number ?? 'Invoice')}</p>
                <p className="text-xs text-slate-400">Due {formatDate(inv.due_date as string) ?? '—'}</p>
              </div>
              <DuesBadge status={(String(inv.status).toUpperCase() as 'PENDING' | 'OVERDUE') || 'PENDING'} />
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

// ── Public component ─────────────────────────────────────────────────────────
export function ResidentDashboard() {
  const query = useQuery({
    queryKey: QK.dashboardResidentView(),
    queryFn:  dashboardApi.residentView,
    staleTime: 60_000,
  });

  if (query.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 size={24} className="animate-spin text-slate-400" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    // Distinguish "your account has no linked resident profile" (a data/setup problem —
    // retrying won't fix it) from a generic network/server error (retrying might help).
    // See src/modules/dashboard/handlers/residentView.js: throws 404 NOT_FOUND with this
    // message when users.resident_id is null or the linked residents row is missing.
    const errorCode = (query.error as { response?: { data?: { code?: string; message?: string } } } | undefined)
      ?.response?.data?.code;
    const isUnlinkedProfile = errorCode === 'NOT_FOUND';

    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {isUnlinkedProfile
            ? "Your account isn't linked to a resident profile yet. Please contact your society admin to complete your setup."
            : "Could not load your dashboard. Please try refreshing."}
        </p>
        {!isUnlinkedProfile && (
          <button
            type="button"
            onClick={() => query.refetch()}
            className="text-xs text-blue-600 underline"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  const { view_type } = query.data;

  if (view_type === 'OWNER_ACTIVE')     return <OwnerActiveView     data={query.data} />;
  if (view_type === 'OWNER_RENTED_OUT') return <OwnerRentedOutView  data={query.data} />;
  if (view_type === 'TENANT')           return <TenantView           data={query.data} />;

  return null;
}
