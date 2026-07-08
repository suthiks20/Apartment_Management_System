import { Button, Card, DataTable, Input, Select, Skeleton, StatusBadge } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, UserCheck, UserMinus, UserX, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { visitorsApi } from "@/api/visitors.api";
import { useScope } from "@/app/scope/ScopeProvider";
import { Pagination } from "../../shared/components/Pagination";

const STATUS_ROUTE_MAP: Record<string, string | undefined> = {
  staff: undefined,
  present: "PRESENT",
  late: "LATE",
  absent: "ABSENT",
};

function parseShiftStart(shiftStart: string, referenceDate: string) {
  const [hours, minutes] = shiftStart.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return new Date(`${referenceDate}T09:00:00`);
  }

  const date = new Date(`${referenceDate}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`);
  return Number.isNaN(date.getTime()) ? new Date(`${referenceDate}T09:00:00`) : date;
}

function calculateAttendanceStatus(attendanceTime: Date, shiftStartTime: Date) {
  return attendanceTime.getTime() <= shiftStartTime.getTime() ? "PRESENT" : "LATE";
}

function formatTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatLocation(latitude?: number | null, longitude?: number | null, accuracy?: number | null) {
  if (latitude == null || longitude == null) return "—";
  const coords = `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`;
  return accuracy != null ? `${coords} (${Math.round(accuracy)}m)` : coords;
}

function createExportFile(content: string, type: string, filename: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function StaffAttendancePage() {
  const { queryParams } = useScope();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { status: routeStatus } = useParams();
  const selectedStatus = routeStatus ? routeStatus.toLowerCase() : "staff";
  const attendanceStatus = STATUS_ROUTE_MAP[selectedStatus] ?? undefined;
  const today = new Date().toISOString().slice(0, 10);
  const [staffId, setStaffId] = useState("");
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [attendanceType, setAttendanceType] = useState("PRESENT");
  const [notes, setNotes] = useState("");
  const [geoCoords, setGeoCoords] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(10);


  useEffect(() => {
    setPage(1);
  }, [queryParams.society_id, selectedStatus]);

  const staffQuery = useQuery({
    queryKey: ["staff-directory", queryParams.society_id],
    queryFn: () => visitorsApi.getStaff({ society_id: queryParams.society_id, page: 1, page_size: 200 }),
    enabled: Boolean(queryParams.society_id),
    retry: false,
  });

  const staffList = normalizeList<Record<string, unknown>>(staffQuery.data?.data?.data ?? staffQuery.data?.data ?? staffQuery.data ?? []);
  const selectedStaff = staffList.find((item) => String(item.id) === staffId) ?? null;
  const selectedShiftStart = String(
    selectedStaff?.shift_start_time ?? selectedStaff?.shift_start ?? selectedStaff?.shiftStart ?? "09:00"
  );

  const addStaffMutation = useMutation({
    mutationFn: (newStaff: Record<string, unknown>) => visitorsApi.addStaff(newStaff),
    onSuccess: () => {
      toast.success("Staff member added");
      qc.invalidateQueries({ queryKey: ["staff-directory", queryParams.society_id] });
      setIsAddStaffOpen(false);
    },
    onError: (error: unknown) => {
      const message = (error as any)?.response?.data?.message ?? (error as Error)?.message ?? "Unable to add staff";
      toast.error(message);
    },
  });

  const summaryQuery = useQuery({
    queryKey: ["staff-attendance-summary", queryParams.society_id, today],
    queryFn: () => visitorsApi.getStaffAttendanceSummary({ society_id: queryParams.society_id, date_from: today, date_to: today }),
    retry: false,
  });

  


  const attendanceQuery = useQuery({
    queryKey: ["staff-attendance", queryParams.society_id, attendanceStatus, page, pageSize, today],
    queryFn: () => visitorsApi.getStaffAttendance({
      society_id: queryParams.society_id,
      status: attendanceStatus,
      date_from: today,
      date_to: today,
      page,
      page_size: pageSize,
    }),
    retry: false,
  });

  const summary = (summaryQuery.data as any)?.data?.data ?? (summaryQuery.data as any)?.data ?? summaryQuery.data ?? {};
  const attendanceSummary = {
    ...summary,
    absent: Math.max(
      0,
      Number(summary.total_staff ?? 0) - (Number(summary.present ?? 0) + Number(summary.late ?? 0))
    ),
  };

  const staffByMobile = staffList.reduce<Record<string, Record<string, unknown>>>((acc, item) => {
    const mobile = String(item.mobile ?? "");
    if (mobile) acc[mobile] = item;
    return acc;
  }, {});

  const rows = normalizeList<Record<string, unknown>>(
    (attendanceQuery.data as any)?.data?.data?.data ?? (attendanceQuery.data as any)?.data?.data ?? attendanceQuery.data?.data ?? attendanceQuery.data ?? []
  );
  const attendanceData = (attendanceQuery.data as any)?.data?.data ?? (attendanceQuery.data as any)?.data ?? {};
  const pagination = (attendanceData as any)?.meta?.pagination ?? (attendanceData as any)?.pagination ?? { total: rows.length };
  const totalRows = Number(pagination.total ?? rows.length);

  const present = rows.filter((r) => String(r.status ?? "") === "PRESENT").length;
  const late = rows.filter((r) => String(r.status ?? "") === "LATE").length;
  const absent = rows.filter((r) => String(r.status ?? "") === "ABSENT").length;

  const stats = useMemo(() => [
    {
      label: "Total Staff",
      value: Number(attendanceSummary.total_staff ?? 0),
      icon: Users,
      color: "bg-blue-100 text-blue-700",
      path: "/visitors/attendance/staff",
      active: selectedStatus === "staff",
    },
    {
      label: "Present",
      value: Number(attendanceSummary.present ?? 0),
      icon: UserCheck,
      color: "bg-green-100 text-green-700",
      path: "/visitors/attendance/present",
      active: selectedStatus === "present",
    },
    {
      label: "Late",
      value: Number(attendanceSummary.late ?? 0),
      icon: UserMinus,
      color: "bg-amber-100 text-amber-700",
      path: "/visitors/attendance/late",
      active: selectedStatus === "late",
    },
    {
      label: "Absent",
      value: Number(attendanceSummary.absent ?? 0),
      icon: UserX,
      color: "bg-red-100 text-red-700",
      path: "/visitors/attendance/absent",
      active: selectedStatus === "absent",
    },
  ], [attendanceSummary, selectedStatus]);

  const attendanceMutation = useMutation({
    mutationFn: () => {
      const attendanceTime = new Date();
      const shiftStartTime = parseShiftStart(selectedShiftStart, today);
      const calculatedStatus = attendanceType === "ABSENT"
        ? "ABSENT"
        : calculateAttendanceStatus(attendanceTime, shiftStartTime);

      return visitorsApi.createStaffAttendance({
        society_id: queryParams.society_id,
        staff_id: staffId,
        attendance_date: today,
        status: calculatedStatus,
        clock_in_at: attendanceType === "ABSENT" ? undefined : attendanceTime.toISOString(),
        clock_out_at: undefined,
        latitude: geoCoords?.latitude,
        longitude: geoCoords?.longitude,
        accuracy: geoCoords?.accuracy,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Attendance recorded");
      qc.invalidateQueries({ queryKey: ["staff-attendance"] });
      qc.invalidateQueries({ queryKey: ["staff-attendance-summary"] });
      setStaffId("");
      setAttendanceType("PRESENT");
      setNotes("");
      setGeoCoords(null);
    },
    onError: () => toast.error("Unable to record attendance"),
  });

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location services are disabled. Please enable GPS/Location and try again.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          toast.error("Location permission denied.");
          return;
        }

        toast.error("Unable to retrieve location.");
      },
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 }
    );
  };

  const selectedStaffName = selectedStaff ? String(selectedStaff.name ?? "") : "";
  const canSubmitAttendance = Boolean(staffId && geoCoords?.latitude && geoCoords?.longitude && geoCoords?.accuracy);
  const selectedStatusLabel = attendanceStatus ? attendanceStatus : "All statuses";

  const exportRows = rows.map((row) => ({
    staff_id: String(row.staff_id ?? ""),
    staff_name: String(row.name ?? ""),
    role: String(row.role ?? ""),
    shift_time: String(row.shift_start_time ?? row.shift_start ?? row.shiftStart ?? "09:00"),
    attendance_time: formatTime(String(row.clock_in_at ?? row.clock_out_at ?? "")),
    location: formatLocation(
      row.latitude as number | null,
      row.longitude as number | null,
      row.accuracy as number | null
    ),
    status: String(row.status ?? ""),
  }));

  const handleExportCsv = () => {
    if (!exportRows.length) {
      toast.error("No attendance records to export.");
      return;
    }

    const headers = ["Staff ID", "Staff Name", "Role", "Shift Time", "Attendance Time", "Location", "Status"];
    const csv = [
      headers.join(","),
      ...exportRows.map((row) =>
        [row.staff_id, row.staff_name, row.role, row.shift_time, row.attendance_time, row.location, row.status]
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ].join("\n");

    createExportFile(csv, "text/csv;charset=utf-8;", `staff_attendance_${today}.csv`);
  };

  const handleExportExcel = () => {
    if (!exportRows.length) {
      toast.error("No attendance records to export.");
      return;
    }

    const tableRows = exportRows
      .map(
        (row) =>
          `<tr>${[row.staff_id, row.staff_name, row.role, row.shift_time, row.attendance_time, row.location, row.status]
            .map((value) => `<td>${String(value ?? "").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</td>`)
            .join("")}</tr>`
      )
      .join("");

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><table><thead><tr><th>${["Staff ID", "Staff Name", "Role", "Shift Time", "Attendance Time", "Location", "Status"].join("</th><th>")}</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    createExportFile(html, "application/vnd.ms-excel", `staff_attendance_${today}.xls`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Visitor & Security / Staff Attendance</p>
        <h1 className="text-2xl font-bold text-gray-900">Staff Attendance</h1>
        <p className="mt-1 text-sm text-gray-500">Today's attendance and clock-in records</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card
            key={s.label}
            className={`p-5 ${s.active ? "border-2 border-blue-500" : ""}`}
          >
            <button
              type="button"
              className="flex w-full items-center justify-between text-left"
              onClick={() => navigate(s.path)}
            >
              <div>
                <p className="text-sm text-gray-500">{s.label}</p>
                {(summaryQuery.isLoading || attendanceQuery.isLoading)
                  ? <Skeleton className="mt-2 h-8 w-12" />
                  : <p className="mt-1 text-3xl font-bold text-gray-900">{s.value}</p>}
              </div>
              <div className={`rounded-lg p-3 ${s.color}`}><s.icon size={22} /></div>
            </button>
          </Card>
        ))}
      </div>


      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-6 space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Attendance Form</h2>
              <p className="text-sm text-gray-500">Record staff attendance with location capture and automatic shift checks.</p>
            </div>
            <div className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
              Today: {today}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Staff Member</label>
              <Select
                value={staffId}
                onChange={(event) => setStaffId(event.target.value)}
                className="w-full"
              >
                <option value="">Select staff member</option>
                {staffList.map((staff) => (
                  <option key={String(staff.id)} value={String(staff.id)}>
                    {String(staff.name ?? "Unknown")} — {String(staff.role ?? "")}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Attendance Type</label>
              <Select
                value={attendanceType}
                onChange={(event) => setAttendanceType(event.target.value)}
                className="w-full"
              >
                <option value="PRESENT">Present</option>
                <option value="ABSENT">Absent</option>
              </Select>
              <p className="mt-2 text-xs text-gray-500">Late status is calculated automatically based on the assigned shift start time.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Staff Name</label>
              <Input value={selectedStaffName} readOnly placeholder="Choose staff to autofill" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Mobile Number</label>
              <Input value={String(selectedStaff?.mobile ?? "")} readOnly placeholder="Staff mobile" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="h-24 w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              placeholder="Optional notes about this attendance record"
            />
          </div>

          <Card className="rounded-xl border border-gray-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-gray-800">Location Status</p>
                <p className="text-sm text-gray-500">Capture GPS before saving attendance.</p>
              </div>
              <span className="text-sm font-medium text-slate-700">{canSubmitAttendance ? "Captured" : "Not captured"}</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <p className="text-xs text-gray-500">Latitude</p>
                <p className="mt-1 text-sm font-medium text-gray-900">{geoCoords?.latitude?.toFixed(6) ?? "—"}</p>
              </div>
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <p className="text-xs text-gray-500">Longitude</p>
                <p className="mt-1 text-sm font-medium text-gray-900">{geoCoords?.longitude?.toFixed(6) ?? "—"}</p>
              </div>
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <p className="text-xs text-gray-500">Accuracy</p>
                <p className="mt-1 text-sm font-medium text-gray-900">{geoCoords?.accuracy ? `${Math.round(geoCoords.accuracy)}m` : "—"}</p>
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              className="h-11 px-4"
              onClick={handleCaptureLocation}
              disabled={attendanceMutation.isPending}
            >
              Capture Location
            </Button>
            <Button
              className="h-11 px-5"
              onClick={() => {
                if (!staffId) {
                  toast.error("Please select a staff member");
                  return;
                }
                if (!canSubmitAttendance) {
                  toast.error("Please capture your location before recording attendance.");
                  return;
                }
                attendanceMutation.mutate();
              }}
              disabled={attendanceMutation.isPending || !canSubmitAttendance}
            >
              {attendanceMutation.isPending ? "Saving..." : "Record Attendance"}
            </Button>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Attendance Log</h2>
              <p className="text-sm text-gray-500">Records for {today} {attendanceStatus ? `— ${attendanceStatus}` : "(all statuses)"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button onClick={() => setIsAddStaffOpen(true)}>
                  <Plus size={16} className="mr-2" />Add Staff
                </Button>
              <Button variant="secondary" className="h-11 px-4" onClick={handleExportCsv} disabled={!rows.length}>
                Export CSV
              </Button>
              <Button variant="secondary" className="h-11 px-4" onClick={handleExportExcel} disabled={!rows.length}>
                Export Excel
              </Button>
            </div>
          </div>

          <DataTable
            title="Attendance Entries"
            rows={rows}
            isLoading={attendanceQuery.isLoading}
            columns={[
              {
                key: "name", header: "STAFF",
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">
                      {String(row.name ?? "?").slice(0, 2).toUpperCase()}
                    </div>
                    <span className="font-medium">{String(row.name ?? "-")}</span>
                  </div>
                ),
              },
              { key: "role", header: "ROLE" },
              { key: "shift_start_time", header: "SHIFT START", render: (row) => <span>{String(row.shift_start_time ?? row.shift_start ?? row.shiftStart ?? "09:00")}</span> },
              { key: "clock_in_at", header: "ATTENDANCE TIME", render: (row) => <span>{formatTime(String(row.clock_in_at ?? ""))}</span> },
              {
                key: "status", header: "STATUS",
                render: (row) => (
                  <span
  className={
    row.status === "PRESENT"
      ? "bg-emerald-100 text-emerald-700 rounded px-2 py-1"
      : row.status === "LATE"
      ? "bg-amber-100 text-amber-700 rounded px-2 py-1"
      : "bg-red-100 text-red-700 rounded px-2 py-1"
  }
>
  <StatusBadge value={String(row.status ?? "")} />
</span>
                ),
              },
              { key: "latitude", header: "LOCATION", render: (row) => <span>{formatLocation(row.latitude as number, row.longitude as number, row.accuracy as number)}</span> },
            ]}
          />

          <Pagination
            page={page}
            pageSize={pageSize}
            total={totalRows}
            onPageChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            itemLabel="records"
          />
        </Card>
      </div>

      {isAddStaffOpen && (
        <AddStaffModal
          societyId={queryParams.society_id}
          staffByMobile={staffByMobile}
          addStaffMutation={addStaffMutation}
          onClose={() => setIsAddStaffOpen(false)}
        />
      )}
    </div>
  );
}

function AddStaffModal({
  onClose,
  societyId,
  addStaffMutation,
  staffByMobile,
}: {
  onClose: () => void;
  societyId?: number;
  addStaffMutation: any;
  staffByMobile: Record<string, Record<string, unknown>>;
}) {
  const [form, setForm] = useState({
    name: "",
    role: "SECURITY",
    mobile: "",
    is_active: true,
  });

  const mobileKey = String(form.mobile).trim();
  const mobileExists = Boolean(mobileKey && staffByMobile[mobileKey]);
  const canSave = Boolean(societyId && form.name.trim() && form.role && mobileKey);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Add Staff Member</h2>
            <p className="mt-1 text-sm text-gray-500">Create a new staff record with mobile validation.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">
            ×
          </button>
        </div>
        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Name *</span>
            <Input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Staff name"
              className="w-full"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Role *</span>
            <Select
              value={form.role}
              onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
              className="w-full"
            >
              <option value="SECURITY">Security</option>
              <option value="HOUSEKEEPING">Housekeeping</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="VENDOR">Vendor</option>
            </Select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-gray-700">Mobile Number *</span>
            <Input
              value={form.mobile}
              onChange={(event) => setForm((prev) => ({ ...prev, mobile: event.target.value }))}
              placeholder="Enter mobile number"
              className="w-full"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-gray-700">Status</span>
            <Select
              value={String(form.is_active)}
              onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.value === "true" }))}
              className="w-full"
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </label>
        </div>
        <div className="flex flex-col gap-3 border-t px-6 py-4 sm:flex-row sm:justify-end">
          <div className="flex-1">
            {!societyId && <p className="text-sm text-red-600">Select a society before adding staff.</p>}
            {mobileExists && (
              <p className="text-sm text-red-600">A staff member with this mobile number already exists.</p>
            )}
          </div>
          <Button variant="secondary" className="h-11 px-4" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="h-11 px-5"
            disabled={!canSave || mobileExists || addStaffMutation.isPending}
            onClick={() => {
              if (!canSave) return;
              addStaffMutation.mutate({
                society_id: societyId,
                name: form.name.trim(),
                role: form.role,
                mobile: form.mobile.trim(),
                is_active: form.is_active,
              });
            }}
          >
            {addStaffMutation.isPending ? "Saving..." : "Add Staff"}
          </Button>
        </div>
      </div>
    </div>
  );
}
