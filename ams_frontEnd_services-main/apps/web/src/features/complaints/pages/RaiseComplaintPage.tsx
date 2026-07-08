import { Button, Card, Input, Select } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, Send } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { complaintsApi } from "@/api/complaints.api";
import { residentsApi } from "@/api/residents.api";
import { useScope } from "@/app/scope/ScopeProvider";

export function RaiseComplaintPage() {
  type ResidentItem = {
    id: string;
    full_name: string;
    mobile: string;
    mobile_primary?: string;
    resident_type?: string;
    is_active?: boolean;
    deleted_at?: string | null;
    move_out_date?: string | null;
    unit_id: string;
    unit_number: string;
  };

  const { queryParams, society } = useScope();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const societyId = queryParams?.society_id ?? society?.society_id ?? 1;

  const [unitId, setUnitId]         = useState("");
  const [unitSearch, setUnitSearch]   = useState("");
  const [showUnitDropdown, setShowUnitDropdown] = useState(false);
  const unitDropdownRef               = useRef<HTMLDivElement>(null);
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle]           = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority]     = useState("MEDIUM");
  const [complaintType, setComplaintType] = useState("USER");
  const [formData, setFormData] = useState<Record<string, unknown>>({
    unit_id: undefined,
    unit_number: undefined,
    raised_by: undefined,
  });
  const [residentSearch, setResidentSearch]     = useState("");
  const [selectedResident, setSelectedResident] = useState<ResidentItem | null>(null);
  const [mobileValue, setMobileValue]           = useState("");
  const [showDropdown, setShowDropdown]         = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImageName, setSelectedImageName] = useState("");
  const [imageError, setImageError]             = useState("");
  const [imagePreview, setImagePreview]         = useState<string | null>(null);
  const [imageUploading, setImageUploading]     = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [successTicket, setSuccessTicket]       = useState<string | null>(null);
  const [showSuccess,   setShowSuccess]         = useState(false);
  const [showCameraModal, setShowCameraModal]   = useState(false);
  const [cameraStream, setCameraStream]         = useState<MediaStream | null>(null);
  const [cameraError, setCameraError]           = useState("");
  const dropdownRef                             = useRef<HTMLDivElement>(null);
  const imageInputRef                           = useRef<HTMLInputElement>(null);
  const videoRef                                = useRef<HTMLVideoElement>(null);
  const canvasRef                               = useRef<HTMLCanvasElement>(null);

  const unitsQuery = useQuery({
    queryKey: ["units-complaint", societyId],
    queryFn: () => residentsApi.getUnits({ society_id: societyId, page: 1, page_size: 99999 }),
    enabled: Boolean(societyId),
    retry: false,
  });
  const units = normalizeList<Record<string, unknown>>(unitsQuery.data?.data ?? unitsQuery.data);
  const occupiedUnits = units.filter((u) => {
    const occupancyStatus = String(u.occupancy_status ?? u.status ?? "").toUpperCase();
    const occupiedStatuses = new Set([
      "OCCUPIED",
      "OWNER_OCCUPIED",
      "TENANT_OCCUPIED",
      "RENTED",
    ]);
    return u.is_occupied === true || occupiedStatuses.has(occupancyStatus);
  });

  const unitSearchTerm = unitSearch.trim().toLowerCase();
  const filteredUnits = unitSearchTerm
    ? occupiedUnits.filter((u) => {
        const text = `${String(u.unit_number ?? "")} ${String(u.block_name ?? "")}`;
        return text.toLowerCase().includes(unitSearchTerm);
      })
    : occupiedUnits.slice(0, 50);

  const catsQuery = useQuery({
    queryKey: ["complaint-categories", societyId],
    queryFn: () => complaintsApi.getCategories({ society_id: societyId }),
    enabled: Boolean(societyId),
    retry: false,
  });
  const categories = normalizeList<Record<string, unknown>>(catsQuery.data?.data ?? catsQuery.data);

  const slaQuery = useQuery({
    queryKey: ["sla-priorities", societyId],
    queryFn: () => complaintsApi.getSlaPriorities({ society_id: societyId }),
    enabled: Boolean(societyId),
    retry: false,
  });
  const slaPriorities = normalizeList<Record<string, unknown>>(slaQuery.data?.data ?? slaQuery.data);

  const { data: residentsRaw } = useQuery({
    queryKey: ["residents-by-unit", societyId, formData.unit_id ?? "all"],
    queryFn: async () => {
      const res = await complaintsApi.getResidentsByUnit({
        society_id: societyId,
        ...(formData.unit_id ? { unit_id: formData.unit_id } : {}),
      });
      return res?.data ?? res;
    },
    enabled: Boolean(societyId),
  });

  const allResidents: ResidentItem[] = Array.isArray(residentsRaw)
    ? residentsRaw
    : (residentsRaw as { data?: ResidentItem[] } | null)?.data ?? [];

  const filteredResidents = residentSearch.trim().length > 0
    ? allResidents.filter((r) =>
        r.full_name?.toLowerCase().includes(residentSearch.toLowerCase()) ||
        r.mobile?.includes(residentSearch)
      )
    : allResidents.slice(0, 50);

  useEffect(() => {
    if (!unitId || allResidents.length === 0) return;
    const residentsForUnit = allResidents.filter(
      (r) => String(r.unit_id) === String(unitId)
    );
    if (residentsForUnit.length === 0) return;

    const activeResidents = residentsForUnit.filter(
      (r) =>
        r.is_active === true &&
        r.deleted_at == null &&
        !r.move_out_date
    );

    const tenant = activeResidents.find(
      (r) => String(r.resident_type ?? "").toUpperCase() === "TENANT"
    );
    const owner = activeResidents.find(
      (r) => String(r.resident_type ?? "").toUpperCase() === "OWNER"
    );
    const primaryResident = tenant ?? owner ?? activeResidents[0];
    if (!primaryResident) return;

    if (!selectedResident || selectedResident.id !== primaryResident.id) {
      setSelectedResident(primaryResident);
      setResidentSearch(primaryResident.full_name ?? "");
      setMobileValue(
        primaryResident.mobile_primary ?? primaryResident.mobile ?? ""
      );
      setFormData((prev: Record<string, unknown>) => ({
        ...prev,
        raised_by: primaryResident.id,
      }));
    }
  }, [unitId, allResidents, selectedResident]);

  const handleSelectResident = (r: ResidentItem) => {
    setSelectedResident(r);
    setResidentSearch(r.full_name ?? "");
    setMobileValue(r.mobile ?? "");
    setShowDropdown(false);

    if (!formData.unit_id && r.unit_id) {
      setUnitId(r.unit_id);
      setFormData((prev: Record<string, unknown>) => ({
        ...prev,
        unit_id:     r.unit_id,
        unit_number: r.unit_number,
        raised_by:   r.id,
      }));
    } else {
      setFormData((prev: Record<string, unknown>) => ({
        ...prev,
        raised_by: r.id,
      }));
    }
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
      if (
        unitDropdownRef.current &&
        !unitDropdownRef.current.contains(e.target as Node)
      ) {
        setShowUnitDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (
      formData.unit_id &&
      allResidents.length === 1 &&
      (!selectedResident || selectedResident.id !== allResidents[0].id)
    ) {
      handleSelectResident(allResidents[0]);
    }
  }, [formData.unit_id, allResidents.length]);

  const priorityHoursMap = slaPriorities.reduce<Record<string, number>>((map, item) => {
    const key = String(item.priority ?? '').toUpperCase();
    const value = Number(item.hours ?? NaN);
    if (key) map[key] = Number.isFinite(value) ? value : map[key] ?? 0;
    return map;
  }, {
    CRITICAL: 4,
    HIGH: 20,
    MEDIUM: 48,
    LOW: 60,
  });
  const selectedPriorityHours = priorityHoursMap[priority] ?? 48;
  const priorityLabelData = [
    { key: 'CRITICAL', label: 'Critical', color: 'text-red-600' },
    { key: 'HIGH',     label: 'High',     color: 'text-orange-600' },
    { key: 'MEDIUM',   label: 'Medium',   color: 'text-yellow-600' },
    { key: 'LOW',      label: 'Low',      color: 'text-gray-600' },
  ];

  const clearSelectedImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setSelectedImageFile(null);
    setSelectedImageName("");
    setImagePreview(null);
    setShowImagePreview(false);
    setImageError("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleImageFile = (file: File | null | undefined) => {
    setImageError("");
    if (!file) { clearSelectedImage(); return; }
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      clearSelectedImage();
      setImageError("Image must be 5MB or smaller.");
      toast.error("Image must be 5MB or smaller.");
      return;
    }
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      clearSelectedImage();
      setImageError("Only JPEG, PNG, or WEBP images are allowed.");
      toast.error("Only JPEG, PNG, or WEBP images are allowed.");
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImageFile(file);
    setSelectedImageName(file.name);
    setImagePreview(URL.createObjectURL(file));
    setImageError("");
  };

  const openCamera = async () => {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setCameraStream(stream);
      setShowCameraModal(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 100);
    } catch {
      setCameraError("Camera not available. Please use Upload Photo instead.");
      toast.error("Camera not available or permission denied.");
    }
  };

  const closeCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCameraModal(false);
    setCameraError("");
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) { toast.error("Failed to capture photo."); return; }
      const file = new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" });
      handleImageFile(file);
      closeCamera();
      toast.success("Photo captured!");
    }, "image/jpeg", 0.92);
  };

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => complaintsApi.create(payload),
    onSuccess: (response: unknown) => {
      const data = (response as { data?: Record<string, unknown> })?.data ?? (response as Record<string, unknown>);
      const ticketNo =
        (data?.ticket_number as string | undefined) ??
        (data?.complaint_number as string | undefined) ??
        (data?.ticket_no as string | undefined) ??
        (data?.id as string | undefined) ??
        "your complaint";
      setSuccessTicket(String(ticketNo));
      setShowSuccess(true);
      qc.invalidateQueries({ queryKey: ["complaints"] });
      // Reset form
      setUnitId("");
      setCategoryId("");
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setComplaintType("USER");
      setFormData({ unit_id: undefined, unit_number: undefined, raised_by: undefined });
      setResidentSearch("");
      setMobileValue("");
      setSelectedResident(null);
      setShowDropdown(false);
      clearSelectedImage();
    },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? (e as Error)?.message
        ?? "Submission failed";
      toast.error(msg);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitId) { toast.error("Please select a unit"); return; }
    if (!categoryId) { toast.error("Please select a category"); return; }
    if (!title.trim()) { toast.error("Complaint title is required"); return; }
    if (!description.trim()) { toast.error("Description is required"); return; }
    if (!formData.raised_by && !selectedResident) {
      alert("Please select the resident raising this complaint.");
      return;
    }

    let uploadedImageUrl: string | null = null;

    if (selectedImageFile) {
      setImageUploading(true);
      try {
        const uploadFormData = new FormData();
        uploadFormData.append("image", selectedImageFile);
        const uploadResponse = await complaintsApi.uploadImage(uploadFormData);
        uploadedImageUrl =
          (uploadResponse?.data as { url?: string } | undefined)?.url ??
          (uploadResponse as unknown as { url?: string })?.url ??
          null;
        if (uploadedImageUrl) {
          toast.success("Photo uploaded");
        }
      } catch (err) {
        console.error("Image upload failed:", err);
      } finally {
        setImageUploading(false);
      }
    }

    const payload = {
      society_id: societyId,
      unit_id: Number(unitId),
      raised_by: selectedResident?.id ?? formData.raised_by,
      cat_id: categoryId,
      title: title.trim(),
      description: description.trim(),
      priority,
      complaint_type: complaintType,
      ...(uploadedImageUrl ? { image_url: uploadedImageUrl } : {}),
    };

    mutation.mutate(payload);
  };

  return (
    <>
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Complaints / Raise Complaint</p>
        <h1 className="text-2xl font-bold text-gray-900">Raise a Complaint</h1>
        <p className="mt-1 text-sm text-gray-500">Submit a new complaint for review and resolution</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Complaint Type <span className="text-red-500">*</span>
                </label>
                <Select
                  value={complaintType}
                  onChange={(e) => setComplaintType(e.target.value)}
                  required
                >
                  <option value="USER">User complaint</option>
                  <option value="MANAGEMENT">Management complaint</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Unit <span className="text-red-500">*</span>
                </label>
                <div className="relative" ref={unitDropdownRef}>
                  <Input
                    value={unitSearch}
                    onChange={(e) => {
                      const value = e.target.value;
                      setUnitSearch(value);
                      setShowUnitDropdown(true);
                      if (unitId) {
                        setUnitId("");
                        setFormData((prev: Record<string, unknown>) => ({
                          ...prev,
                          unit_id: undefined,
                          unit_number: undefined,
                          raised_by: undefined,
                        }));
                        setSelectedResident(null);
                        setResidentSearch("");
                        setMobileValue("");
                      }
                    }}
                    onFocus={() => setShowUnitDropdown(true)}
                    placeholder="Type unit number"
                    required
                  />
                  {showUnitDropdown && filteredUnits.length > 0 && (
                    <div className="absolute z-50 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg max-h-60 overflow-y-auto">
                      {filteredUnits.map((u) => {
                        const optionLabel = `${String(u.unit_number ?? "-")}${u.block_name ? ` · ${u.block_name}` : ""}`;
                        const optionValue = String(u.unit_id ?? u.id ?? "");
                        return (
                          <button
                            key={optionValue}
                            type="button"
                            className="w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0"
                            onClick={() => {
                              setUnitId(optionValue);
                              setUnitSearch(optionLabel);
                              setFormData((prev: Record<string, unknown>) => ({
                                ...prev,
                                unit_id: optionValue,
                                unit_number: String(u.unit_number ?? optionLabel),
                              }));
                              setShowUnitDropdown(false);
                              setSelectedResident(null);
                              setResidentSearch("");
                              setMobileValue("");
                            }}
                          >
                            {optionLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Category <span className="text-red-500">*</span>
                </label>
                <Select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="">Select category</option>
                  {categories.length > 0
                    ? categories.map((c) => (
                        <option key={String(c.id ?? c.category_id)} value={String(c.id ?? c.category_id)}>
                          {String(c.category_name ?? c.name ?? "-")}
                        </option>
                      ))
                    : (
                      <>
                        <option value="plumbing">Plumbing</option>
                        <option value="electrical">Electrical</option>
                        <option value="security">Security</option>
                        <option value="housekeeping">Housekeeping</option>
                        <option value="amenities">Amenities</option>
                        <option value="others">Others</option>
                      </>
                    )}
                </Select>
              </div>
            </div>

            {/* ── Resident Name + Mobile ── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Resident Name <span className="text-red-500">*</span>
                </label>
                <div className="relative" ref={dropdownRef}>
                  <input
                    type="text"
                    placeholder="Search resident name..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={residentSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setResidentSearch(val);
                      setShowDropdown(true);
                      if (selectedResident && val !== selectedResident.full_name) {
                        setSelectedResident(null);
                        setFormData((prev: Record<string, unknown>) => ({
                          ...prev,
                          raised_by: undefined,
                        }));
                      }
                      if (!val) {
                        setSelectedResident(null);
                        setFormData((prev: Record<string, unknown>) => ({
                          ...prev,
                          raised_by: undefined,
                        }));
                      }
                    }}
                    onFocus={() => setShowDropdown(true)}
                  />

                  {showDropdown && filteredResidents.length > 0 && (
                    <div className="absolute z-50 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg max-h-52 overflow-y-auto">
                      {filteredResidents.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className="w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0"
                          onClick={() => handleSelectResident(r)}
                        >
                          <p className="font-medium text-gray-900">
                            {r.full_name}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Unit: {r.unit_number ?? "—"}
                            {r.mobile ? ` • ${r.mobile}` : ""}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  {showDropdown && residentSearch.trim().length > 0 && filteredResidents.length === 0 && (
                    <div className="absolute z-50 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg px-4 py-3 text-sm text-gray-400">
                      No resident found for "{residentSearch}"
                    </div>
                  )}
                </div>

                {selectedResident && (
                  <p className="mt-1 text-xs text-green-600 font-medium">
                    ✓ {selectedResident.full_name} selected
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mobile Number
                </label>
                <input
                  type="text"
                  placeholder="Auto-filled or enter manually"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={mobileValue}
                  onChange={(e) => setMobileValue(e.target.value)}
                />
                <p className="mt-1 text-xs text-gray-400">
                  {selectedResident
                    ? "Auto-filled — edit if incorrect"
                    : "Select resident above or enter manually"}
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Complaint Title <span className="text-red-500">*</span>
              </label>
              <Input placeholder="Brief summary of the issue" value={title}
                onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                className="h-28 w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                placeholder="Describe the issue in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Priority</label>
              <div className="flex gap-2">
                {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`flex-1 rounded-md border py-2 text-xs font-semibold transition ${
                      priority === p
                        ? p === "CRITICAL" ? "border-2 border-red-400 bg-red-50 text-red-700 font-semibold"
                          : p === "HIGH" ? "border-2 border-orange-400 bg-orange-50 text-orange-700 font-semibold"
                          : p === "MEDIUM" ? "border-2 border-yellow-400 bg-yellow-50 text-yellow-700 font-semibold"
                          : "border-2 border-green-400 bg-green-50 text-green-700 font-semibold"
                        : "border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:border-gray-300"
                    }`}
                  >{p}</button>
                ))}
              </div>
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                Response target for selected priority: <strong>{selectedPriorityHours} hours</strong>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Attach Photo (optional)</label>
              <div className="relative">
                {/* Gallery / file picker input */}
                <input
                  ref={imageInputRef}
                  id="complaint-photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    handleImageFile(e.target.files?.[0] ?? null);
                    e.target.value = "";
                  }}
                />
                <div
                  className={`flex min-h-[96px] items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                    imagePreview
                      ? "border-green-400 bg-green-50 cursor-pointer"
                      : "border-gray-300"
                  }`}
                  onClick={() => {
                    if (imagePreview) {
                      imageInputRef.current?.click();
                    }
                  }}
                >
                  {imageUploading ? (
                    <div className="flex flex-col items-center text-blue-500">
                      <Loader2 size={22} className="animate-spin mb-1" />
                      <p className="text-xs">Uploading…</p>
                    </div>
                  ) : imagePreview ? (
                    <div className="flex items-center gap-3 px-3">
                      <div className="relative inline-block">
                        <img
                          src={imagePreview}
                          alt="Selected complaint attachment"
                          className="h-20 w-20 cursor-pointer rounded-lg object-cover"
                          onClick={(event) => {
                            event.stopPropagation();
                            setShowImagePreview(true);
                          }}
                        />
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            clearSelectedImage();
                          }}
                          className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white transition-colors hover:bg-red-600"
                        >
                          ✕
                        </button>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-green-700">✓ Selected — {selectedImageName}</p>
                        <p className="mt-1 text-xs text-gray-400">
                          <button
                            type="button"
                            className="hover:text-gray-600"
                            onClick={(event) => {
                              event.stopPropagation();
                              imageInputRef.current?.click();
                            }}
                          >
                            Click to replace
                          </button>
                          <span className="px-1">|</span>
                          <button
                            type="button"
                            className="hover:text-gray-600"
                            onClick={(event) => {
                              event.stopPropagation();
                              setShowImagePreview(true);
                            }}
                          >
                            Click image to preview
                          </button>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-2">
                      <p className="text-xs text-gray-400 font-medium">Add a photo (optional)</p>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            imageInputRef.current?.click();
                          }}
                          className="flex items-center gap-2 rounded-lg border border-gray-300
                                     bg-white px-4 py-2 text-sm font-medium text-gray-600
                                     hover:bg-gray-50 hover:border-gray-400 transition-colors"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none"
                               viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round"
                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          Upload Photo
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openCamera(); }}
                          className="flex items-center gap-2 rounded-lg border border-blue-200
                                     bg-blue-50 px-4 py-2 text-sm font-medium text-blue-600
                                     hover:bg-blue-100 hover:border-blue-300 transition-colors"
                        >
                          <Camera size={16} />
                          Open Camera
                        </button>
                      </div>
                      <p className="text-xs text-gray-300">JPEG, PNG or WEBP • Max 5MB</p>
                    </div>
                  )}
                </div>
              </div>
              {imageError && (
                <p className="mt-2 text-sm text-red-600">{imageError}</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" type="button"
                onClick={() => {
                  setUnitId("");
                  setCategoryId("");
                  setTitle("");
                  setDescription("");
                  setPriority("MEDIUM");
                  setFormData({ unit_id: undefined, unit_number: undefined, raised_by: undefined });
                  setComplaintType("USER");
                  setResidentSearch("");
                  setMobileValue("");
                  setSelectedResident(null);
                  clearSelectedImage();
                  setShowDropdown(false);
                }}>
                Cancel
              </Button>
              <Button className="flex-1" type="submit" disabled={mutation.isPending || imageUploading}>
                {mutation.isPending
                  ? <><Loader2 size={15} className="mr-1 animate-spin" />Submitting…</>
                  : <><Send size={15} className="mr-1" />Submit Complaint</>}
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-semibold text-gray-900">SLA Guidelines</h3>
            <div className="mt-3 space-y-3">
              {categoryId && categories.length > 0 ? (
                (() => {
                  const selectedCategory = categories.find((c) => String(c.id ?? c.category_id) === categoryId);
                  return selectedCategory ? (
                    <>
                      <div className="rounded-lg bg-blue-50 p-3">
                        <p className="text-sm font-medium text-blue-900">
                          <strong>{String(selectedCategory.category_name ?? "")}</strong>
                        </p>
                        <p className="mt-1 text-sm text-blue-800">
                          Response within <strong>{Number(selectedCategory.sla_hours ?? 48)} hours</strong>
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      {priorityLabelData.map((item) => (
                        <div key={item.key} className="flex items-center justify-between text-sm">
                          <span className={`font-semibold ${item.color}`}>{item.label}</span>
                          <span className="text-gray-500">Response within {priorityHoursMap[item.key]} hours</span>
                        </div>
                      ))}
                    </>
                  );
                })()
              ) : (
                <>
                  {priorityLabelData.map((item) => (
                    <div key={item.key} className="flex items-center justify-between text-sm">
                      <span className={`font-semibold ${item.color}`}>{item.label}</span>
                      <span className="text-gray-500">Response within {priorityHoursMap[item.key]} hours</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold text-gray-900">Complaint Process</h3>
            <ol className="mt-3 space-y-2 text-sm text-gray-600">
              <li className="flex gap-2"><span className="font-bold text-blue-600">1.</span> Submit complaint with details</li>
              <li className="flex gap-2"><span className="font-bold text-blue-600">2.</span> Management reviews and assigns</li>
              <li className="flex gap-2"><span className="font-bold text-blue-600">3.</span> Assigned staff resolves the issue</li>
              <li className="flex gap-2"><span className="font-bold text-blue-600">4.</span> You receive resolution notification</li>
            </ol>
          </Card>
        </div>
      </div>
    </div>

    {showImagePreview && imagePreview && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        onClick={() => setShowImagePreview(false)}
      >
        <div
          className="relative max-h-[90vh] max-w-4xl"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-bold text-gray-700 shadow hover:bg-gray-100"
            onClick={() => setShowImagePreview(false)}
          >
            ×
          </button>
          <img
            src={imagePreview}
            alt="Selected complaint attachment preview"
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
          />
        </div>
      </div>
    )}

    {showSuccess && (
      <div className="fixed inset-0 z-50 flex items-center
                      justify-center bg-black/40 backdrop-blur-sm">
        <div className="relative w-full max-w-sm mx-4 rounded-2xl
                        bg-white shadow-2xl p-8 flex flex-col
                        items-center text-center">

          {/* Green check */}
          <div className="flex h-16 w-16 items-center justify-center
                          rounded-full bg-green-100 mb-4">
            <svg className="h-8 w-8 text-green-500" fill="none"
                 viewBox="0 0 24 24" stroke="currentColor"
                 strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round"
                    d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-1">
            Complaint Submitted!
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            Your complaint has been registered successfully.
          </p>

          {/* Ticket number box */}
          <div className="rounded-xl bg-blue-50 border border-blue-200
                          px-5 py-3 mb-4 w-full">
            <p className="text-xs text-blue-500 font-medium mb-0.5">
              Ticket Number
            </p>
            <p className="text-lg font-bold text-blue-700 tracking-wide">
              {successTicket}
            </p>
          </div>

          <p className="text-xs text-gray-400 mb-6">
            Our team will review and assign this shortly.
          </p>

          {/* Buttons */}
          <div className="flex gap-3 w-full">
            <button
              type="button"
              onClick={() => {
                setShowSuccess(false);
                setSuccessTicket(null);
              }}
              className="flex-1 rounded-xl border border-gray-200
                         py-2.5 text-sm font-medium text-gray-600
                         hover:bg-gray-50 transition-colors"
            >
              Raise Another
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSuccess(false);
                setSuccessTicket(null);
                navigate("/complaints");
              }}
              className="flex-1 rounded-xl bg-blue-600 py-2.5
                         text-sm font-medium text-white
                         hover:bg-blue-700 transition-colors"
            >
              View Complaints
            </button>
          </div>

        </div>
      </div>
    )}
    {/* ── Camera Modal ── */}
    {showCameraModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
        <div className="relative w-full max-w-lg mx-4 rounded-2xl bg-black overflow-hidden shadow-2xl">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gray-900">
            <p className="text-sm font-semibold text-white">Take a Photo</p>
            <button
              type="button"
              onClick={closeCamera}
              className="rounded-full p-1.5 text-gray-400 hover:text-white hover:bg-gray-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none"
                   viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Video feed */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full aspect-video object-cover bg-black"
          />

          {/* Hidden canvas for capture */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Capture button */}
          <div className="flex items-center justify-center py-5 bg-gray-900 gap-4">
            <button
              type="button"
              onClick={closeCamera}
              className="rounded-full px-5 py-2 text-sm font-medium text-gray-400
                         border border-gray-600 hover:border-gray-400 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={capturePhoto}
              className="flex items-center gap-2 rounded-full bg-white px-6 py-3
                         text-sm font-bold text-gray-900 hover:bg-gray-100
                         transition-colors shadow-lg"
            >
              <Camera size={18} />
              Capture
            </button>
          </div>

          {cameraError && (
            <p className="px-4 pb-3 text-xs text-red-400 text-center">{cameraError}</p>
          )}
        </div>
      </div>
    )}
    </>
  );
}
