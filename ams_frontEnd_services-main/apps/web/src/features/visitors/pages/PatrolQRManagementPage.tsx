import { Card, DataTable } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QrCode, RefreshCw, Download, Printer } from "lucide-react";
import { useState } from "react";
import QRCode from "react-qr-code";
import { toast } from "sonner";
import { patrolApi } from "@/api/patrol.api";
import { useScope } from "@/app/scope/ScopeProvider";
import { Pagination } from "../../shared/components/Pagination";

export function PatrolQRManagementPage() {
  const { queryParams } = useScope();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ block_name: "", floor_number: 1, label: "", latitude: "", longitude: "", allowed_radius_meters: 30 });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: raw, isLoading } = useQuery({
    queryKey: ["patrol-qr-points", queryParams, page, pageSize],
    queryFn: () => patrolApi.getQrPoints({ society_id: queryParams.society_id, page, page_size: pageSize }),
    retry: false,
  });
  const data = (raw as any)?.data?.data ?? (raw as any)?.data ?? raw;
  const points = normalizeList<Record<string, unknown>>(
    (data as any)?.data ?? data
  );
  const pagination = (data as any)?.meta?.pagination ?? (data as any)?.pagination ?? { total: points.length };
  const totalRows = Number(pagination.total ?? points.length);

  const createMutation = useMutation({
    mutationFn: () => patrolApi.createQrPoint({
      society_id:            queryParams.society_id,
      block_name:            form.block_name,
      floor_number:          Number(form.floor_number),
      label:                 form.label,
      latitude:              form.latitude !== "" ? Number(form.latitude) : null,
      longitude:             form.longitude !== "" ? Number(form.longitude) : null,
      allowed_radius_meters: Number(form.allowed_radius_meters),
    }),
    onSuccess: (data: any) => {
      const point = (data?.data?.data ?? data?.data) as Record<string, unknown> | null;
      if (point) {
        setSelected(point);
      }
      qc.invalidateQueries({ queryKey: ["patrol-qr-points"] });
      setShowForm(false);
      setForm({ block_name: "", floor_number: 1, label: "", latitude: "", longitude: "", allowed_radius_meters: 30 });
      toast.success("QR point created");
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? "Failed to create QR point"),
  });

  const regenMutation = useMutation({
    mutationFn: (id: string) => patrolApi.regenerateQrPoint(id, { society_id: queryParams.society_id }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["patrol-qr-points"] }); toast.success("QR regenerated"); },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? "Failed to regenerate"),
  });

  const getDownloadFileName = (point: Record<string, unknown>) => {
    const block = String(point.block_name ?? "block").trim().replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_-]/g, "");
    const label = String(point.label ?? "point").trim().replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_-]/g, "");
    return `QR_${block || "block"}_${label || "label"}.png`;
  };

  const downloadQrPointImage = async () => {
    if (!selected) return;
    const svg = document.querySelector(".patrol-qr-preview svg") as SVGSVGElement | null;
    if (!svg) {
      toast.error("Unable to find QR preview.");
      return;
    }

    const serializer = new XMLSerializer();
    const svgData = serializer.serializeToString(svg);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        toast.error("Unable to render QR image.");
        URL.revokeObjectURL(url);
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) {
          toast.error("Unable to create PNG file.");
          URL.revokeObjectURL(url);
          return;
        }
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = getDownloadFileName(selected);
        a.click();
        URL.revokeObjectURL(downloadUrl);
        URL.revokeObjectURL(url);
      }, "image/png");
    };
    img.onerror = () => {
      toast.error("Unable to render QR image.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const printQrPoint = () => {
    const svg = document.querySelector(".patrol-qr-preview svg") as SVGSVGElement | null;
    if (!svg) {
      toast.error("Unable to find QR preview.");
      return;
    }

    const serializer = new XMLSerializer();
    const svgData = serializer.serializeToString(svg);
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Unable to open print window.");
      return;
    }

    printWindow.document.write(`<!DOCTYPE html><html><head><title>Print QR</title><style>body{margin:0;padding:24px;display:flex;align-items:center;justify-content:center;height:100vh;background:#f7fafc;}img{max-width:100%;height:auto;}</style></head><body><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}" alt="QR Code"/></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">Visitor & Security / Security Patrol Monitoring</p>
          <h1 className="text-2xl font-bold text-gray-900">QR Point Management</h1>
          <p className="mt-1 text-sm text-gray-500">Create, view and regenerate QR codes for patrol checkpoints</p>
        </div>
        <button onClick={() => setShowForm(v => !v)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          + Add QR Point
        </button>
      </div>

      {showForm && (
        <Card className="p-5 space-y-3">
          <h2 className="font-semibold">New QR Patrol Point</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { key: "block_name", label: "Block Name", type: "text" },
              { key: "floor_number", label: "Floor", type: "number" },
              { key: "label", label: "Label / Location", type: "text" },
              { key: "latitude", label: "Latitude (optional)", type: "number" },
              { key: "longitude", label: "Longitude (optional)", type: "number" },
              { key: "allowed_radius_meters", label: "Radius (m)", type: "number" },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
                <input type={f.type} className="w-full rounded border px-3 py-2 text-sm" value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !form.block_name || !form.label}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
              {createMutation.isPending ? "Creating..." : "Create QR Point"}
            </button>
            <button onClick={() => setShowForm(false)} className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
          </div>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div>
          <DataTable
            title="All QR Points"
            rows={points}
            isLoading={isLoading}
            columns={[
              { key: "label",       header: "LABEL" },
              { key: "block_name",  header: "BLOCK" },
              { key: "floor_number",header: "FLOOR" },
              { key: "is_active",   header: "ACTIVE", render: (r) => r.is_active ? "Yes" : "No" },
              { key: "actions",     header: "ACTIONS", render: (r) => (
                <div className="flex gap-2">
                  <button onClick={() => setSelected(r)} className="text-xs text-blue-600 hover:underline flex items-center gap-1"><QrCode size={12} /> View QR</button>
                  <button onClick={() => regenMutation.mutate(String(r.id))} className="text-xs text-amber-600 hover:underline flex items-center gap-1"><RefreshCw size={12} /> Regen</button>
                </div>
              )},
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
        {selected && (
          <Card className="p-5 flex flex-col items-center gap-4">
            <h2 className="text-base font-semibold">{String(selected.label)}</h2>
            <p className="text-xs text-gray-500">{String(selected.block_name ?? "")} - Floor {String(selected.floor_number ?? "")}</p>
            <div className="patrol-qr-preview bg-white p-3 rounded border"><QRCode value={String(selected.qr_payload ?? selected.id ?? "")} size={180} /></div>
            <p className="text-xs text-gray-500">Radius: {String(selected.allowed_radius_meters ?? "30")}m</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button onClick={downloadQrPointImage} className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">
                <Download size={14} className="mr-1" /> Download PNG
              </button>
              <button onClick={printQrPoint} className="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                <Printer size={14} className="mr-1" /> Print QR
              </button>
            </div>
            <button onClick={() => setSelected(null)} className="text-xs text-gray-400 hover:text-gray-600 underline">Close</button>
          </Card>
        )}
      </div>
    </div>
  );
}
