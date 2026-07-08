import { Button, DataTable } from "@ams/ui";
import { formatCurrency, normalizeList, http } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { financialsApi } from "@/api/financials.api";
import { useScope } from "@/app/scope/ScopeProvider";
import { Pagination } from "../../shared/components/Pagination";

function formatPenaltyDate(dateValue: unknown) {
  const text = String(dateValue ?? "").trim();
  if (!text) return "-";
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
}

function ApplyPenaltyModal({ open, onClose, societyId, onSuccess }: { open: boolean; onClose: () => void; societyId?: number; onSuccess: () => void }) {
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ applied_date: today, unit_id: "", reason: "", amount: "" });

  const { data: unitsRaw } = useQuery({
    queryKey: ["units-for-penalty", societyId],
    queryFn: () => http.get("/units", {
      params: {
        society_id: societyId,
        page: 1,
        page_size: 99999,
      },
    }),
    enabled: open && Boolean(societyId),
  });

  const units = useMemo(() => normalizeList<Record<string, unknown>>((unitsRaw as any)?.data?.data ?? (unitsRaw as any)?.data ?? unitsRaw), [unitsRaw]);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => financialsApi.createPenalty(payload),
    onSuccess: () => {
      toast.success("Penalty created successfully");
      queryClient.invalidateQueries({ queryKey: ["penalties"] });
      onSuccess();
      setForm({ applied_date: today, unit_id: "", reason: "", amount: "" });
      onClose();
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.response?.data?.errors?.[0]?.message || "Failed to create penalty";
      toast.error(message);
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const amount = Number(form.amount);
    if (!form.applied_date || !form.unit_id || !form.reason.trim() || !Number.isFinite(amount) || amount <= 0) {
      toast.error("Please fill all required penalty fields with a valid amount.");
      return;
    }

    mutation.mutate({
      society_id: societyId,
      applied_date: form.applied_date,
      unit_id: Number(form.unit_id),
      reason: form.reason.trim(),
      amount,
      status: "OVERDUE",
    });
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Apply Penalty</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Applied Date</label>
              <input className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none" type="date" required value={form.applied_date} onChange={(e) => setForm((f) => ({ ...f, applied_date: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Unit</label>
              <select className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none" required value={form.unit_id} onChange={(e) => setForm((f) => ({ ...f, unit_id: e.target.value }))}>
                <option value="">Select unit</option>
                {units.map((unit) => (
                  <option key={String(unit.unit_id ?? unit.id)} value={String(unit.unit_id ?? unit.id)}>{String(unit.unit_number ?? unit.unitId ?? unit.id)}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">Reason</label>
            <input className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none" placeholder="Late payment penalty" required value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">Amount</label>
            <input className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={mutation.isPending}>{mutation.isPending ? "Applying…" : "Apply Penalty"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PenaltyManagementPage() {
  const { queryParams, society } = useScope();
  const societyId = society?.society_id ?? queryParams?.society_id;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: raw, isLoading } = useQuery({
    queryKey: ["penalties", societyId],
    queryFn: () => financialsApi.getPenalties({ society_id: societyId, page: 1, pageSize: 99999 }),
    enabled: Boolean(societyId),
    retry: false,
  });

  const rows = normalizeList<Record<string, unknown>>(raw?.data ?? raw);
  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <ApplyPenaltyModal open={modalOpen} onClose={() => setModalOpen(false)} societyId={societyId} onSuccess={() => queryClient.invalidateQueries({ queryKey: ["penalties"] })} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Finance / Penalty Management</p>
          <h1 className="text-2xl font-bold text-gray-900">Penalty Management</h1>
          <p className="mt-1 text-sm text-gray-500">{rows.length} penalty records</p>
        </div>
        <Button variant="danger" onClick={() => setModalOpen(true)}><AlertTriangle size={15} className="mr-1" />Apply Penalty</Button>
      </div>

      <DataTable
        title="Penalties"
        rows={pagedRows}
        isLoading={isLoading}
        columns={[
          { key: "applied_date", header: "APPLIED DATE", render: (row) => <span>{formatPenaltyDate(row.applied_date)}</span> },
          { key: "unit_number", header: "UNIT" },
          { key: "reason", header: "REASON" },
          { key: "amount", header: "AMOUNT", render: (row) => <span className="font-semibold text-red-600">{formatCurrency(Number(row.amount ?? 0))}</span> },
          {
            key: "status", header: "STATUS",
            render: (row) => {
              const s = String(row.status ?? "OVERDUE").toUpperCase();
              return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s === "PAID" ? "bg-green-100 text-green-700" : s === "WAIVED" ? "bg-gray-100 text-gray-600" : "bg-red-100 text-red-700"}`}>{s}</span>;
            }
          },
        ]}
      />
      {rows.length > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          itemLabel="penalties"
        />
      )}
    </div>
  );
}
