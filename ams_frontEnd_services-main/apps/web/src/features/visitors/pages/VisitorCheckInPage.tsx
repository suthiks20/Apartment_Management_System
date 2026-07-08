import { Button, Card, Input, Select } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, UserCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import QRCode from "react-qr-code";
import { toast } from "sonner";
import { residentsApi } from "@/api/residents.api";
import { visitorsApi } from "@/api/visitors.api";
import { useScope } from "@/app/scope/ScopeProvider";

function mobileError(value: string, touched: boolean): string | null {
  if (!touched) return null;
  if (!value) return "Mobile number is required";
  if (!/^\d{10}$/.test(value)) return "Enter a valid 10-digit mobile number";
  return null;
}

export function VisitorCheckInPage() {
  const { queryParams, society } = useScope();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [mobileTouched, setMobileTouched] = useState(false);
  const [unitId, setUnitId] = useState("");
  const [type, setType] = useState("WALK_IN");
  const [purpose, setPurpose] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [createdVisitor, setCreatedVisitor] = useState<Record<string, unknown> | null>(null);

  // ── Units list ──────────────────────────────────────────────────────────────
  const unitsQuery = useQuery({
    queryKey: ["units-checkin", queryParams.society_id],
    queryFn: () => residentsApi.getUnits({ society_id: queryParams.society_id, page: 1, page_size: 300 }),
    enabled: Boolean(queryParams.society_id),
    retry: false,
  });
  const units = unitsQuery.data?.data ?? [];

  // ── Unit detail (auto-fetched on unit selection) ────────────────────────────
  const unitDetailQuery = useQuery({
    queryKey: ["unit-detail-checkin", unitId],
    queryFn: () => residentsApi.getUnitDetail(Number(unitId)),
    enabled: Boolean(unitId),
    retry: false,
  });
  const unitDetail = unitDetailQuery.data ?? null;

  // Primary contact: tenant if rented, else owner
  const residentName = String(
    (unitDetail as any)?.tenant?.full_name ??
    (unitDetail as any)?.owner?.full_name ?? ""
  );
  const residentMobile = String(
    (unitDetail as any)?.tenant?.mobile_primary ??
    (unitDetail as any)?.owner?.mobile_primary ?? ""
  );

  // ── Validation ───────────────────────────────────────────────────────────────
  const showAll = submitted;
  const isMobileValid = /^\d{10}$/.test(mobile);
  const mobileErr = mobileError(mobile, mobileTouched || showAll);
  const nameErr = showAll && !name.trim() ? "Visitor name is required" : null;
  const unitErr = showAll && !unitId ? "Please select a unit" : null;
  const purposeErr = showAll && !purpose.trim() ? "Purpose is required" : null;

  // Can submit only when all required fields are filled, mobile is valid, and unit detail is loaded
  const canSubmit =
    Boolean(name.trim()) &&
    isMobileValid &&
    Boolean(unitId) &&
    !unitDetailQuery.isLoading &&
    Boolean(purpose.trim());

  // ── Create visitor mutation ─────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: () =>
      visitorsApi.createVisitor({
        society_id: queryParams.society_id ?? society?.society_id ?? 1,
        unit_id: Number(unitId) || undefined,
        visitor_name: name.trim(),
        visitor_mobile: mobile,
        visitor_type: type,
        purpose: purpose.trim(),
        vehicle_number: vehicle.trim() || undefined,
      }),
    onSuccess: (res: any) => {
      const envelope = res?.data?.data ?? res?.data ?? res;
      const visitor = envelope?.qr_token ? envelope : (envelope?.data ?? envelope);
      toast.success("Visitor registered successfully");
      setCreatedVisitor(visitor);
      qc.invalidateQueries({ queryKey: ["visitors"] });
      qc.invalidateQueries({ queryKey: ["visitors-logs"] });
      qc.invalidateQueries({ queryKey: ["guard-visitors"] });
      qc.invalidateQueries({ queryKey: ["visitors-security"] });
      qc.invalidateQueries({ queryKey: ["visitors-dashboard"] });
      setName(""); setMobile(""); setMobileTouched(false);
      setUnitId(""); setPurpose(""); setVehicle(""); setType("WALK_IN");
      setSubmitted(false);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string; errors?: Array<{ property?: string; code?: string }> } } };
      const residentIdError = err.response?.data?.errors?.find(
        (item) => item.property === "resident_id" && item.code === "NOT_NULL_VIOLATION"
      );
      const msg = residentIdError
        ? "Visitor check-in failed. If this is a pre-approved visitor, please provide a Resident ID."
        : err.response?.data?.message ?? (e as Error)?.message ?? "Check-in failed";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setMobileTouched(true);
    if (!canSubmit) return;
    mutation.mutate();
  };

  const visitorQrToken = createdVisitor?.qr_token ? String(createdVisitor.qr_token) : "";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Visitor &amp; Security / Visitor Check-In</p>
        <h1 className="text-2xl font-bold text-gray-900">Visitor Check-In</h1>
        <p className="mt-1 text-sm text-gray-500">Register visitor entry at the gate</p>
      </div>

      {createdVisitor && (
        <Card className="p-6 flex flex-col items-center gap-4">
          <h2 className="font-semibold text-gray-900">Visitor QR Code</h2>
          <p className="text-sm text-gray-500">{String(createdVisitor.visitor_name ?? "")}</p>
          {visitorQrToken ? (
            <>
              <div className="visitor-qr-code bg-white p-3 rounded border">
                <QRCode value={visitorQrToken} size={256} level="M" />
              </div>
              <button
                type="button"
                onClick={() => {
                  const svg = document.querySelector(".visitor-qr-code svg");
                  if (!svg) return;
                  const svgData = new XMLSerializer().serializeToString(svg);
                  const blob = new Blob([svgData], { type: "image/svg+xml" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `visitor-qr-${String(createdVisitor.id ?? "pass")}.svg`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="text-sm text-blue-600 hover:underline"
              >
                Download QR
              </button>
              <p className="text-xs text-gray-400 text-center">Show this to the guard for entry</p>
            </>
          ) : (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700">
              QR unavailable — please regenerate
            </div>
          )}
          <button
            type="button"
            onClick={() => setCreatedVisitor(null)}
            className="text-sm text-gray-500 hover:text-gray-700 underline"
          >
            Dismiss
          </button>
        </Card>
      )}

      <div className="mx-auto w-full max-w-3xl">
        <Card className="p-6">
          <h2 className="mb-5 text-base font-semibold text-gray-900">Visitor Details</h2>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">

            {/* Name + Mobile */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Visitor Name <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={Boolean(nameErr)}
                  className={nameErr ? "border-red-400 focus:ring-red-200" : ""}
                />
                {nameErr && <p className="mt-1 text-xs text-red-600">{nameErr}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="10-digit mobile"
                  inputMode="numeric"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  onBlur={() => setMobileTouched(true)}
                  aria-invalid={Boolean(mobileErr)}
                  className={mobileErr ? "border-red-400 focus:ring-red-200" : ""}
                  maxLength={10}
                />
                {mobileErr
                  ? <p className="mt-1 text-xs text-red-600">{mobileErr}</p>
                  : mobile.length > 0 && !isMobileValid
                  ? <p className="mt-1 text-xs text-gray-400">{mobile.length}/10 digits</p>
                  : null}
              </div>
            </div>

            {/* Unit + Type */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Visiting Unit <span className="text-red-500">*</span>
                </label>
                <Select
                  value={unitId}
                  onChange={(e) => { setUnitId(e.target.value); }}
                  aria-invalid={Boolean(unitErr)}
                  className={unitErr ? "border-red-400 focus:ring-red-200" : ""}
                  disabled={unitsQuery.isLoading}
                >
                  <option value="">
                    {unitsQuery.isLoading ? "Loading units…" : "Select unit"}
                  </option>
                  {units.map((u: any) => (
                    <option key={u.unit_id ?? u.id} value={String(u.unit_id ?? u.id)}>
                      {u.unit_number ?? "-"}
                      {u.block_name ? ` — ${u.block_name}` : ""}
                    </option>
                  ))}
                </Select>
                {unitErr && <p className="mt-1 text-xs text-red-600">{unitErr}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Visitor Type</label>
                <Select value={type} onChange={(e) => setType(e.target.value)}>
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
              </div>
            </div>

            {/* Unit detail panel — auto-populated after unit selection */}
            {unitId && (
              <div className="rounded-lg border border-gray-200 bg-slate-50 px-4 py-3 text-sm">
                {unitDetailQuery.isLoading ? (
                  <div className="flex items-center gap-2 text-gray-500">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Looking up resident…</span>
                  </div>
                ) : unitDetail ? (
                  <div className="space-y-1">
                    <p className="font-medium text-gray-800">
                      Unit {String((unitDetail as any).unit_number ?? "")}
                      {(unitDetail as any).block_name ? ` · ${(unitDetail as any).block_name}` : ""}
                    </p>
                    {residentName && (
                      <p className="text-gray-600">
                        Resident: <span className="font-medium text-gray-900">{residentName}</span>
                        {residentMobile && <span className="ml-2 text-gray-400">({residentMobile})</span>}
                      </p>
                    )}
                    {!residentName && (
                      <p className="text-gray-400 italic">No resident on record for this unit</p>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {/* Purpose + Vehicle */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Purpose of Visit <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="Brief purpose (e.g. Meeting, Delivery)"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                aria-invalid={Boolean(purposeErr)}
                className={purposeErr ? "border-red-400 focus:ring-red-200" : ""}
              />
              {purposeErr && <p className="mt-1 text-xs text-red-600">{purposeErr}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Vehicle Number (optional)</label>
              <Input
                placeholder="KA-01-AB-1234"
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                type="button"
                onClick={() => {
                  setName(""); setMobile(""); setMobileTouched(false);
                  setUnitId(""); setPurpose(""); setVehicle(""); setType("WALK_IN");
                  setSubmitted(false);
                }}
              >
                Clear
              </Button>
              <Button
                className="flex-1"
                type="submit"
                disabled={mutation.isPending || (submitted && !canSubmit) || unitDetailQuery.isLoading}
                title={
                  unitDetailQuery.isLoading
                    ? "Waiting for unit details…"
                    : !canSubmit && submitted
                    ? "Fill all required fields"
                    : undefined
                }
              >
                {mutation.isPending ? (
                  <><Loader2 size={15} className="mr-1 animate-spin" />Registering…</>
                ) : unitDetailQuery.isLoading && unitId ? (
                  <><Loader2 size={15} className="mr-1 animate-spin" />Loading unit…</>
                ) : (
                  <><UserCheck size={15} className="mr-1" />Register Visitor</>
                )}
              </Button>
            </div>

          </form>
        </Card>
      </div>
    </div>
  );
}
