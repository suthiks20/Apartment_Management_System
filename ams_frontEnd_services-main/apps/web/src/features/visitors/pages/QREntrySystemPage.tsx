import { Button, Card, DataTable, Input, StatusBadge } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Phone, QrCode, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { visitorsApi } from "@/api/visitors.api";
import { residentsExtApi, type ResidentQRScanResult } from "@/app/api/client";
import { useScope } from "@/app/scope/ScopeProvider";
import { Pagination } from "../../shared/components/Pagination";

export function QREntrySystemPage() {
  const { queryParams } = useScope();
  const qc = useQueryClient();
  const [passId, setPassId] = useState("");
  const [verified, setVerified] = useState<Record<string, unknown> | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{ visitor_id: string; qr_token: string; pass_id?: string; valid: boolean } | null>(null);
  const [scanMessage, setScanMessage] = useState<string>("Ready to scan QR code");
  const [scanError, setScanError] = useState<string | null>(null);
  const [isScannerInitializing, setIsScannerInitializing] = useState(false);
  const [selectedCameraLabel, setSelectedCameraLabel] = useState<string | null>(null);
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [residentQRToken, setResidentQRToken] = useState<string | null>(null);
  const [residentScanError, setResidentScanError] = useState<string | null>(null);
  const [passesPage, setPassesPage] = useState(1);
  const [passesPageSize, setPassesPageSize] = useState(10);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const { data: raw, isLoading } = useQuery({
    queryKey: ["visitor-passes-qr", queryParams],
    queryFn: () => visitorsApi.getPasses({ society_id: queryParams.society_id }),
    retry: false,
  });
  const passes = normalizeList<Record<string, unknown>>(
    (raw as any)?.data?.data?.data ?? (raw as any)?.data?.data ?? raw?.data ?? raw
  );
  const activePasses = passes.filter((p) => p.is_active);
  const pagedActivePasses = activePasses.slice((passesPage - 1) * passesPageSize, passesPage * passesPageSize);

  const { data: residentScanData, isLoading: residentScanLoading } = useQuery<ResidentQRScanResult>({
    queryKey: ["resident-qr-verify", residentQRToken],
    queryFn: () => residentsExtApi.verifyResidentQR(residentQRToken!),
    enabled: Boolean(residentQRToken),
    retry: false,
    onError: () => setResidentScanError("Could not verify resident QR. Please try again."),
  } as any);

  const checkInMut = useMutation({
    mutationFn: ({ visitorId, qr_token }: { visitorId: string; qr_token: string }) =>
      visitorsApi.checkIn(visitorId, { qr_token, society_id: queryParams.society_id }),
    onSuccess: (res: any) => {
      const name = res?.data?.data?.visitor_name ?? res?.data?.visitor_name ?? "Visitor";
      toast.success(`✅ ${name} checked in successfully!`);
      qc.invalidateQueries({ queryKey: ["guard-visitors"] });
      qc.invalidateQueries({ queryKey: ["visitors-logs"] });
      qc.invalidateQueries({ queryKey: ["visitors-security"] });
      qc.invalidateQueries({ queryKey: ["visitors-dashboard"] });
      setScanResult(null);
    },
    onError: () => toast.error("Check-in failed"),
  });

  const checkInPassMut = useMutation({
    mutationFn: ({ passId }: { passId: string }) => visitorsApi.checkInPass(passId, { society_id: queryParams.society_id }),
    onSuccess: () => {
      toast.success("Visitor checked in via Pass QR!");
      qc.invalidateQueries({ queryKey: ["guard-visitors"] });
      qc.invalidateQueries({ queryKey: ["visitors-logs"] });
      qc.invalidateQueries({ queryKey: ["visitors-security"] });
      qc.invalidateQueries({ queryKey: ["visitors-dashboard"] });
      setScanResult(null);
    },
    onError: () => toast.error("Pass check-in failed"),
  });

  const stopCamera = async () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }

    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }

    setIsScanning(false);
    setSelectedCameraLabel(null);
    console.debug("Camera stopped and resources released");
  };

  const lastScanDataRef = useRef<string | null>(null);

  const scanFrame = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (video.readyState !== HTMLMediaElement.HAVE_ENOUGH_DATA) {
      animFrameRef.current = requestAnimationFrame(scanFrame);
      return;
    }

    const width = video.videoWidth || 300;
    const height = video.videoHeight || 300;
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(video, 0, 0, width, height);

    try {
      const jsQR = (await import("jsqr")).default;
      const imgData = ctx.getImageData(0, 0, width, height);
      const code = jsQR(imgData.data, imgData.width, imgData.height);
      if (code?.data) {
        const rawPayload = code.data.trim();
        if (lastScanDataRef.current === rawPayload) {
          animFrameRef.current = requestAnimationFrame(scanFrame);
          return;
        }

        lastScanDataRef.current = rawPayload;
        console.debug("QR raw content:", rawPayload);

        // Resident QR: starts with "RES:"
        if (rawPayload.startsWith("RES:")) {
          console.debug("Resident QR detected:", rawPayload);
          if (animFrameRef.current) {
            cancelAnimationFrame(animFrameRef.current);
            animFrameRef.current = null;
          }
          stopCamera();
          setResidentQRToken(rawPayload);
          setResidentScanError(null);
          return;
        }

        const decoded = visitorsApi.verifyQrToken(rawPayload);
        if (decoded && !decoded.error) {
          console.debug("QR decoded payload:", decoded);
          // Cancel the animation loop FIRST before stopCamera to prevent extra frames
          if (animFrameRef.current) {
            cancelAnimationFrame(animFrameRef.current);
            animFrameRef.current = null;
          }
          stopCamera();
          setScanResult({
            visitor_id: decoded.visitor_id ?? "",
            qr_token: rawPayload,
            pass_id: decoded.pass_id ?? undefined,
            valid: true,
          });
          return;
        }

        const errorCode = decoded?.error ?? "unknown_error";
        console.warn("QR token validation failed", { rawPayload, errorCode });
        setScanError(
          errorCode === "expired"
            ? "QR code has expired. Please generate a new Guest Pass."
            : errorCode === "invalid_format"
            ? "QR code format invalid. Please scan a valid Guest Pass QR."
            : "Invalid QR code or unsupported token format."
        );
        setScanMessage("Invalid QR. Please try again with a valid visitor QR code.");
        window.setTimeout(() => {
          lastScanDataRef.current = null;
          setScanError(null);
        }, 2000);
      }
    } catch (error) {
      console.warn("QR scan error", error);
      setScanError("Error scanning QR code. Please try again.");
      lastScanDataRef.current = null; // reset so next frame can retry
    }

    animFrameRef.current = requestAnimationFrame(scanFrame);
  };

  const enumerateCameras = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      console.debug("Camera enumeration not supported");
      return [];
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((device) => device.kind === "videoinput");
      setAvailableCameras(videoDevices);
      console.debug("Available video devices:", videoDevices);
      return videoDevices;
    } catch (error) {
      console.error("Failed to enumerate cameras", error);
      return [];
    }
  };

  const startCamera = async () => {
    if (isScanning || isScannerInitializing) return;
    if (!navigator.mediaDevices) {
      setScanError("Camera support is not available in this browser.");
      toast.error("Camera support is not available in this browser.");
      console.error("navigator.mediaDevices is undefined");
      return;
    }

    if (typeof navigator.mediaDevices.getUserMedia !== "function") {
      setScanError("Camera getUserMedia is not available in this browser.");
      toast.error("Camera access is not supported by this browser.");
      console.error("navigator.mediaDevices.getUserMedia is not a function");
      return;
    }

    setIsScannerInitializing(true);
    setScanMessage("Checking camera devices...");
    setScanError(null);

    try {
      const devices = await enumerateCameras();
      if (devices.length === 0) {
        setScanError("No camera device detected.");
        toast.error("No camera device detected.");
        console.error("No video input devices found");
        return;
      }

      const camera = devices[0];
      setSelectedCameraLabel(camera.label || "Default camera");
      console.debug("Selected camera for scanning:", camera);

      const constraints: MediaStreamConstraints = {
        video: camera.deviceId
          ? {
              deviceId: { exact: camera.deviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : {
              facingMode: "environment",
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.debug("getUserMedia stream obtained", stream);
      cameraStreamRef.current = stream;

      if (!videoRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        throw new Error("Video element not mounted before camera start");
      }

      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setIsScanning(true);
      setScanMessage(`Scanning using ${camera.label || "your camera"}`);
      lastScanDataRef.current = null;
      animFrameRef.current = requestAnimationFrame(scanFrame);
      console.debug("Camera preview started");
    } catch (error: any) {
      if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
        setScanError("Camera permission denied. Please allow camera access.");
      } else if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
        setScanError("No camera device found. Please connect a camera and try again.");
      } else {
        setScanError("Unable to start the camera. Please try again.");
      }
      toast.error("Camera access denied or unavailable");
      console.error("Camera start failed", error);
    } finally {
      setIsScannerInitializing(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleVerify = () => {
    const found = passes.find(
      (p) =>
        String(p.id ?? "").toLowerCase().includes(passId.toLowerCase()) ||
        String(p.visitor_name ?? "").toLowerCase().includes(passId.toLowerCase())
    );
    setVerified(found ?? null);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Visitor & Security / QR Entry System</p>
        <h1 className="text-2xl font-bold text-gray-900">QR Entry System</h1>
        <p className="mt-1 text-sm text-gray-500">Scan QR code or enter pass ID for gate entry</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="flex flex-col items-center justify-center p-8 text-center">
          <h2 className="mb-4 text-base font-semibold text-gray-900">QR Scanner</h2>
          <div className="relative flex h-80 w-80 items-center justify-center rounded-xl bg-gray-50 overflow-hidden">
            <div className="absolute left-2 top-2 h-6 w-6 border-l-2 border-t-2 border-blue-600 rounded-tl z-10" />
            <div className="absolute right-2 top-2 h-6 w-6 border-r-2 border-t-2 border-blue-600 rounded-tr z-10" />
            <div className="absolute bottom-2 left-2 h-6 w-6 border-b-2 border-l-2 border-blue-600 rounded-bl z-10" />
            <div className="absolute bottom-2 right-2 h-6 w-6 border-b-2 border-r-2 border-blue-600 rounded-br z-10" />
            <video
              ref={videoRef}
              className={`h-80 w-80 rounded-xl object-cover ${isScanning ? "" : "opacity-0"}`}
              playsInline
              muted
              autoPlay
            />
            {!isScanning ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-gray-300">
                <QrCode size={80} />
                <p className="mt-2 text-xs text-gray-400">Point camera at QR code</p>
              </div>
            ) : null}
          </div>
          <canvas ref={canvasRef} width={300} height={300} className="hidden" />

          {residentQRToken ? (
            <div className="mt-4 w-full space-y-3">
              {residentScanLoading ? (
                <p className="text-sm text-gray-500 text-center">Verifying resident…</p>
              ) : residentScanError ? (
                <p className="text-sm text-red-500 text-center">{residentScanError}</p>
              ) : residentScanData ? (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-left space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                      {residentScanData.full_name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{residentScanData.full_name}</p>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${residentScanData.resident_type === "OWNER" ? "bg-green-100 text-green-700" : residentScanData.resident_type === "TENANT" ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-600"}`}>
                        {residentScanData.resident_type}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2 text-gray-700">
                      <Building2 size={14} className="shrink-0 text-gray-400" />
                      <span>{residentScanData.unit_number} · {residentScanData.block_name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700">
                      <Phone size={14} className="shrink-0 text-gray-400" />
                      <span>{residentScanData.mobile_primary ?? "—"}</span>
                    </div>
                    {residentScanData.owner && (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 space-y-1">
                        <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Owner</p>
                        <div className="flex items-center gap-2 text-gray-700">
                          <User size={14} className="shrink-0 text-gray-400" />
                          <span>{residentScanData.owner.full_name}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700">
                          <Phone size={14} className="shrink-0 text-gray-400" />
                          <span>{residentScanData.owner.mobile_primary ?? "—"}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
              <Button variant="secondary" className="w-full" onClick={() => { setResidentQRToken(null); setResidentScanError(null); setScanMessage("Ready to scan QR code"); }}>
                Scan Again
              </Button>
            </div>
          ) : scanResult ? (
            <div className="mt-4 w-full space-y-3">
              {scanResult.pass_id ? (
                <>
                  <p className="text-sm font-medium text-green-700">QR decoded — Pass ID: {scanResult.pass_id}</p>
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                    disabled={checkInPassMut.isPending}
                    onClick={() => checkInPassMut.mutate({ passId: String(scanResult.pass_id) })}
                  >
                    {checkInPassMut.isPending ? "Checking in..." : "Confirm Pass Check-In"}
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-green-700">QR decoded — Visitor ID: {scanResult.visitor_id}</p>
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                    disabled={checkInMut.isPending}
                    onClick={() => checkInMut.mutate({ visitorId: scanResult.visitor_id, qr_token: scanResult.qr_token })}
                  >
                    {checkInMut.isPending ? "Checking in..." : "Confirm Check-In"}
                  </Button>
                </>
              )}
              <Button variant="secondary" className="w-full" onClick={() => { setScanResult(null); setScanError(null); setScanMessage("Ready to scan QR code"); }}>
                Cancel
              </Button>
            </div>
          ) : (
            <>
              <Button className="mt-5" onClick={isScanning ? stopCamera : startCamera} disabled={isScannerInitializing}>
                <QrCode size={15} className="mr-1" />
                {isScannerInitializing ? "Initializing Camera..." : isScanning ? "Stop Scanner" : "Start Scanner"}
              </Button>
              {selectedCameraLabel ? (
                <p className="mt-2 text-xs text-gray-500">Using camera: {selectedCameraLabel}</p>
              ) : null}
              <p className="mt-3 text-sm text-gray-500">{scanMessage}</p>
              {isScanning && (
                <p className="mt-1 text-xs text-blue-500 animate-pulse">
                  Hold QR code steady, 10–15 cm from camera
                </p>
              )}
              {scanError ? <p className="mt-1 text-sm text-red-500">{scanError}</p> : null}
            </>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-gray-900">Manual Lookup</h2>
          <p className="mb-4 text-sm text-gray-500">Enter pass ID or visitor name to verify</p>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Pass ID / Visitor Name</label>
              <Input
                placeholder="e.g. pass ID or visitor name"
                value={passId}
                onChange={(e) => { setPassId(e.target.value); setVerified(null); }}
                className="font-mono"
              />
            </div>
            <Button className="w-full" disabled={!passId.trim()} onClick={handleVerify}>
              Verify &amp; Allow Entry
            </Button>
          </div>

          <div className="mt-6 rounded-lg border border-gray-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Lookup Result</p>
            {verified ? (
              <div className="mt-2 space-y-1">
                <p className="text-sm font-semibold text-green-700">Pass Found</p>
                <p className="text-sm text-gray-700">{String(verified.visitor_name ?? "-")}</p>
                <p className="text-xs text-gray-500">
                  Unit {String(verified.unit_number ?? "-")} · Valid {String(verified.valid_from ?? "-")} – {String(verified.valid_until ?? "-")}
                </p>
              </div>
            ) : passId.trim() ? (
              <p className="mt-2 text-sm text-red-500">No matching pass found</p>
            ) : (
              <p className="mt-2 text-sm text-gray-400">No pass scanned yet</p>
            )}
          </div>
        </Card>
      </div>

      <DataTable
        title="Active Passes"
        rows={pagedActivePasses}
        isLoading={isLoading}
        columns={[
          { key: "visitor_name",  header: "VISITOR" },
          { key: "resident_name", header: "RESIDENT" },
          { key: "unit_number",   header: "UNIT" },
          { key: "valid_from",    header: "FROM" },
          { key: "valid_until",   header: "TO" },
          { key: "pass_purpose",  header: "PURPOSE" },
          {
            key: "is_active", header: "STATUS",
            render: (row) => <StatusBadge value={row.is_active ? "ACTIVE" : "CLOSED"} />,
          },
        ]}
      />
      <Pagination
        page={passesPage}
        pageSize={passesPageSize}
        total={activePasses.length}
        onPageChange={setPassesPage}
        onPageSizeChange={(size) => { setPassesPageSize(size); setPassesPage(1); }}
        itemLabel="active passes"
      />
    </div>
  );
}
