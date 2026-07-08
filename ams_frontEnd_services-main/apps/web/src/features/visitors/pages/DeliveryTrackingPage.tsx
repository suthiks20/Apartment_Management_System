import { Button, DataTable, SearchBox, StatusBadge } from "@ams/ui";
import { Pagination } from "../../shared/components/Pagination";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckSquare, Download, Loader2, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { utils, writeFile } from "xlsx";
import { visitorsApi } from "@/api/visitors.api";
import { residentsApi } from "@/api/residents.api";
import { useScope } from "@/app/scope/ScopeProvider";

type DeliveryRow = Record<string, unknown>;
type ResidentOption = {
  id: string;
  name: string;
  unitId: string;
  unitNumber: string;
};

function formatCell(value: unknown) {
  return String(value ?? "-");
}

function downloadFile(content: string, type: string, filename: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsvValue(value: unknown) {
  return `"${formatCell(value).replace(/"/g, '""')}"`;
}

function deliveryExportRows(rows: DeliveryRow[]) {
  return rows.map((row) => ({
    "Delivery Type": formatCell(row.delivery_type),
    "Delivery Agent": formatCell(row.delivered_by_name),
    Company: formatCell(row.delivery_from),
    Resident: formatCell(row.resident_name),
    Unit: formatCell(row.unit_number),
    "Tracking Number": formatCell(row.tracking_number),
    Status: formatCell(row.status),
    "Delivery Date": formatCell(row.delivered_to_resident_at),
    "Received Date": formatCell(row.received_at),
  }));
}

function AddDeliveryModal({ societyId, onClose }: { societyId?: number; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    resident_id: "", unit_id: "", delivery_type: "COURIER", delivery_from: "",
    tracking_number: "", delivered_by_name: "", delivered_by_mobile: "",
  });
  const [residentSearch, setResidentSearch] = useState("");
  const [residentError, setResidentError] = useState("");
  const [showResidentOptions, setShowResidentOptions] = useState(false);

  const hasSocietyId = Boolean(societyId);
  const residentsQuery = useQuery({
    queryKey: ["residents-delivery", societyId],
    queryFn: () => residentsApi.getAll({ society_id: societyId, page: 1, page_size: 300 }),
    enabled: hasSocietyId,
  });
  const unitsQuery = useQuery({
    queryKey: ["units-delivery", societyId],
    queryFn: () => residentsApi.getUnits({ society_id: societyId, page: 1, page_size: 300 }),
    enabled: hasSocietyId,
  });
  const units = normalizeList<Record<string, unknown>>(unitsQuery.data?.data ?? unitsQuery.data);
  const residents = useMemo<ResidentOption[]>(() => {
    return normalizeList<Record<string, unknown>>(residentsQuery.data?.data ?? residentsQuery.data)
      .map((resident) => ({
        id: String(resident.resident_id ?? resident.id ?? ""),
        name: String(resident.full_name ?? ""),
        unitId: String(resident.unit_id ?? ""),
        unitNumber: String(resident.unit_number ?? "-"),
      }))
      .filter((resident) => resident.id && resident.name);
  }, [residentsQuery.data]);

  const filteredResidents = useMemo(() => {
    const needle = residentSearch.trim().toLowerCase();
    const options = needle
      ? residents.filter((resident) =>
          resident.name.toLowerCase().includes(needle)
          || resident.unitNumber.toLowerCase().includes(needle)
        )
      : residents;

    return options.slice(0, 8);
  }, [residentSearch, residents]);

  const selectResident = (resident: ResidentOption) => {
    setForm((f) => ({ ...f, resident_id: resident.id, unit_id: resident.unitId }));
    setResidentSearch(`${resident.name} (${resident.unitNumber})`);
    setResidentError("");
    setShowResidentOptions(false);
  };

  const mut = useMutation({
    mutationFn: () => {
      if (!societyId) {
        throw new Error("Delivery cannot be logged because Society is not selected.");
      }
      if (!form.resident_id) {
        throw new Error("Resident must be selected before logging a delivery.");
      }
      return visitorsApi.addDelivery({
        society_id:          societyId,
        unit_id:             Number(form.unit_id),
        resident_id:         form.resident_id,
        delivery_type:       form.delivery_type,
        delivery_from:       form.delivery_from.trim() || undefined,
        tracking_number:     form.tracking_number.trim() || undefined,
        delivered_by_name:   form.delivered_by_name.trim() || undefined,
        delivered_by_mobile: form.delivered_by_mobile.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Delivery logged");
      qc.invalidateQueries({ queryKey: ["deliveries"] });
      onClose();
    },
    onError: (e: unknown) => toast.error((e as Error)?.message ?? "Failed to log delivery"),
  });

  const handleSubmit = () => {
    if (!form.resident_id) {
      setResidentError("Resident must be selected before logging a delivery.");
      return;
    }
    mut.mutate();
  };

  const cls = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-semibold text-gray-900">Log Delivery</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="grid grid-cols-2 gap-4 p-6">
          <label className="relative col-span-2 block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Resident *</span>
            <input
              value={residentSearch}
              onChange={(e) => {
                setResidentSearch(e.target.value);
                setForm((f) => ({ ...f, resident_id: "" }));
                setResidentError("");
                setShowResidentOptions(true);
              }}
              onFocus={() => setShowResidentOptions(true)}
              placeholder="Search resident name or unit"
              className={cls}
            />
            {showResidentOptions && (
              <div className="absolute z-10 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                {filteredResidents.length ? filteredResidents.map((resident) => (
                  <button
                    key={resident.id}
                    type="button"
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-blue-50"
                    onClick={() => selectResident(resident)}
                  >
                    <span className="font-medium text-gray-800">{resident.name}</span>
                    <span className="text-gray-500">{resident.unitNumber}</span>
                  </button>
                )) : (
                  <div className="px-3 py-2 text-sm text-gray-500">No residents found</div>
                )}
              </div>
            )}
            {residentError && <p className="mt-1 text-xs text-red-600">{residentError}</p>}
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Unit *</span>
            <select value={form.unit_id}
              onChange={(e) => {
                setForm((f) => ({ ...f, unit_id: e.target.value, resident_id: "" }));
                setResidentSearch("");
              }}
              className={cls}>
              <option value="">Select unit</option>
              {units.map((u) => (
                <option key={String(u.unit_id ?? u.id)} value={String(u.unit_id ?? u.id)}>
                  {String(u.unit_number ?? "-")}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Type *</span>
            <select value={form.delivery_type}
              onChange={(e) => setForm((f) => ({ ...f, delivery_type: e.target.value }))}
              className={cls}>
              <option value="COURIER">Courier</option>
              <option value="FOOD">Food</option>
              <option value="PARCEL">Parcel</option>
              <option value="GROCERY">Grocery</option>
              <option value="LAUNDRY">Laundry</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">From (Company)</span>
            <input value={form.delivery_from}
              onChange={(e) => setForm((f) => ({ ...f, delivery_from: e.target.value }))}
              placeholder="e.g. Amazon, Swiggy" className={cls} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Tracking #</span>
            <input value={form.tracking_number}
              onChange={(e) => setForm((f) => ({ ...f, tracking_number: e.target.value }))}
              placeholder="Optional" className={cls} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Delivery Agent</span>
            <input value={form.delivered_by_name}
              onChange={(e) => setForm((f) => ({ ...f, delivered_by_name: e.target.value }))}
              placeholder="Agent name" className={cls} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Agent Mobile</span>
            <input value={form.delivered_by_mobile}
              onChange={(e) => setForm((f) => ({ ...f, delivered_by_mobile: e.target.value }))}
              placeholder="Mobile" className={cls} />
          </label>
        </div>
        <div className="flex justify-end gap-3 border-t px-6 py-4">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button type="button" disabled={!form.unit_id || !hasSocietyId || mut.isPending} onClick={handleSubmit}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
            {mut.isPending && <Loader2 size={14} className="animate-spin" />}
            Log Delivery
          </button>
          {!hasSocietyId && (
            <p className="col-span-2 text-sm text-red-600">Society selection is required before logging a delivery.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function CollectButton({ id, societyId }: { id: string; societyId?: number }) {
  const qc = useQueryClient();
  const mut = useMutation({
    mutationFn: () => visitorsApi.collectDelivery(id, societyId ? { society_id: societyId } : undefined),
    onSuccess: () => {
      toast.success("Marked as collected");
      qc.invalidateQueries({ queryKey: ["deliveries"] });
    },
    onError: () => toast.error("Failed to update"),
  });
  return (
    <button type="button" disabled={mut.isPending}
      onClick={() => mut.mutate()}
      className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-50 disabled:opacity-50">
      {mut.isPending ? <Loader2 size={12} className="animate-spin" /> : <CheckSquare size={12} />}
      Collect
    </button>
  );
}

export function DeliveryTrackingPage() {
  const { queryParams, society } = useScope();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const societyId = queryParams.society_id ?? society?.society_id;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(1);
  }, [queryParams.society_id]);

  const { data: raw, isLoading } = useQuery({
    queryKey: ["deliveries", societyId, search, page, pageSize],
    queryFn: () => visitorsApi.getDeliveries({
      society_id: societyId,
      page,
      page_size: pageSize,
    }),
    enabled: Boolean(societyId),
    retry: false,
  });

  const responseBody = (raw as any)?.data?.data?.data ?? (raw as any)?.data?.data ?? (raw as any)?.data ?? raw;
  const pagination = (raw as any)?.data?.data?.meta?.pagination ?? (raw as any)?.data?.meta?.pagination ?? (raw as any)?.meta?.pagination ?? { total: 0 };
  const rows = useMemo(() => {
    const list = normalizeList<Record<string, unknown>>(responseBody);
    const filter = search.trim().toLowerCase();
    if (!filter) {
      return list;
    }

    return list.filter((r) =>
      String(r.delivered_by_name ?? "").toLowerCase().includes(filter)
      || String(r.delivery_from ?? "").toLowerCase().includes(filter)
      || String(r.unit_number ?? "").toLowerCase().includes(filter)
      || String(r.resident_name ?? "").toLowerCase().includes(filter)
      || String(r.tracking_number ?? "").toLowerCase().includes(filter)
      || String(r.delivery_type ?? "").toLowerCase().includes(filter)
      || String(r.status ?? "").toLowerCase().includes(filter)
    );
  }, [responseBody, search]);

  const exportRows = useMemo(() => deliveryExportRows(rows), [rows]);

  const exportCsv = () => {
    if (!exportRows.length) {
      toast.error("No deliveries to export");
      return;
    }

    const headers = Object.keys(exportRows[0]);
    const csv = [
      headers.map(toCsvValue).join(","),
      ...exportRows.map((row) => headers.map((header) => toCsvValue(row[header as keyof typeof row])).join(",")),
    ].join("\r\n");

    downloadFile(csv, "text/csv;charset=utf-8;", `delivery_tracking_${new Date().toISOString().slice(0, 10)}.csv`);
    toast.success("CSV exported");
  };

  const exportExcel = () => {
    if (!exportRows.length) {
      toast.error("No deliveries to export");
      return;
    }

    const worksheet = utils.json_to_sheet(exportRows);
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, "Deliveries");
    writeFile(workbook, `delivery_tracking_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success("Excel exported");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Visitor & Security / Delivery Tracking</p>
          <h1 className="text-2xl font-bold text-gray-900">Delivery Tracking</h1>
          <p className="mt-1 text-sm text-gray-500">{rows.length} deliveries</p>
        </div>
        <Button onClick={() => setAddOpen(true)}><Plus size={15} className="mr-1" />Log Delivery</Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox className="max-w-md" placeholder="Search agent, company, resident, unit..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
            <Download size={15} className="mr-1" />Export CSV
          </Button>
          <Button variant="secondary" onClick={exportExcel} disabled={!rows.length}>
            <Download size={15} className="mr-1" />Export Excel
          </Button>
        </div>
      </div>


      <DataTable
        title="Deliveries"
        rows={rows}
        isLoading={isLoading}
        columns={[
          { key: "delivery_type",     header: "TYPE" },
          { key: "delivered_by_name", header: "AGENT" },
          { key: "delivery_from",     header: "COMPANY" },
          { key: "resident_name",     header: "RESIDENT" },
          { key: "unit_number",       header: "UNIT" },
          { key: "tracking_number",   header: "TRACKING #" },
          { key: "received_at",       header: "RECEIVED" },
          {
            key: "status", header: "STATUS",
            render: (row) => <StatusBadge value={String(row.status ?? "RECEIVED")} />,
          },
          {
            key: "actions", header: "",
            render: (row) =>
              String(row.status ?? "").toUpperCase() !== "DELIVERED"
                ? <CollectButton id={String(row.id)} societyId={queryParams.society_id} />
                : <span className="text-xs text-gray-400">Collected</span>,
          },
        ]}
      />


      <Pagination
        page={page}
        pageSize={pageSize}
        total={pagination.total}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        itemLabel="deliveries"
      />

      {addOpen && (
        <AddDeliveryModal
          societyId={society?.society_id ?? queryParams.society_id}
          onClose={() => setAddOpen(false)}
        />
      )}
    </div>
  );
}
