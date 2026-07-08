import { Card } from "@ams/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle, Play, Square, Camera, Navigation, AlertTriangle, BadgeCheck, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { patrolApi } from "@/api/patrol.api";
import { useScope } from "@/app/scope/ScopeProvider";

export function PatrolScanPage() {
  const qc = useQueryClient();
  const { selectedSocietyId } = useScope();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [patrolSession, setPatrolSession] = useState<any>(null);
  const [qrPayload, setQrPayload] = useState("");
  const [geoCoords, setGeoCoords] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"idle" | "acquiring" | "ok" | "denied">("idle");
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("Ready to scan patrol QR checkpoint");
  const [scanResult, setScanResult] = useState<Record<string, unknown> | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>(new Date().toLocaleTimeString());
  const [sessionDuration, setSessionDuration] = useState<string>("0:00");
  const [fraudCount, setFraudCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const geoWatchRef = useRef<number | null>(null);
  const sessionStartRef = useRef<Date | null>(null);

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Update session duration every second
  useEffect(() => {
    if (!sessionStartRef.current) {
      return;
    }
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - sessionStartRef.current!.getTime()) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      setSessionDuration(`${minutes}:${String(seconds).padStart(2, "0")}`);
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionId, patrolSession?.started_at]);

  // Fetch active patrol session for the current user when society is selected
  const activePatrolQuery = useQuery({
    queryKey: ["active-patrol", selectedSocietyId],
    queryFn: async () => {
      const res = await patrolApi.getActivePatrol({ society_id: selectedSocietyId });
      return res?.data?.data ?? null;
    },
    enabled: !!selectedSocietyId,
  });

  const activeSession = patrolSession ?? activePatrolQuery.data ?? null;
  const scannerEnabled = activeSession?.patrol_status === "ACTIVE";
  const canEndPatrol = Boolean(sessionId ?? activeSession?.id);

  useEffect(() => {
    const activePatrol = activePatrolQuery.data;
    if (activePatrol && !sessionId) {
      setSessionId(String(activePatrol.id));
      setPatrolSession(activePatrol);
      sessionStartRef.current = activePatrol.started_at
        ? new Date(activePatrol.started_at)
        : new Date();
      setSessionDuration("0:00");
    }
  }, [activePatrolQuery.data]);

  const { data: fraudData } = useQuery({
    queryKey: ["fraud-flags", selectedSocietyId],
    queryFn: async () => {
      try {
        const res = await patrolApi.getFraudFlags({ society_id: selectedSocietyId, is_reviewed: false, page: 1, page_size: 100 });
        // Backend: {success, data: {data:[…], meta:{…}}} — extract inner data array
        return res?.data?.data?.data ?? [];
      } catch {
        return [];
      }
    },
    enabled: !!selectedSocietyId && !!sessionId,
    refetchInterval: 10000, // Refetch every 10s
  });

  useEffect(() => {
    if (fraudData) {
      setFraudCount(Array.isArray(fraudData) ? fraudData.length : 0);
    }
  }, [fraudData]);

  // Geolocation setup
  useEffect(() => {
    if (!sessionId) {
      setGeoCoords(null);
      setGeoStatus("idle");
      return;
    }
    if (!navigator.geolocation) {
      setGeoStatus("denied");
      return;
    }

    setGeoStatus("acquiring");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGeoStatus("ok");
        console.log("Geo initial position:", pos.coords);
      },
      (err) => {
        console.log("Geo error:", err);
        setGeoStatus("denied");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );

    // start watching position and keep updating coordinates
    if (navigator.geolocation.watchPosition) {
      const id = navigator.geolocation.watchPosition(
        (pos) => {
          setGeoCoords({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
          setGeoStatus("ok");
          console.log("Geo watch update:", pos.coords);
        },
        (err) => {
          console.log("Geo watch error:", err);
          setGeoStatus("denied");
        },
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
      geoWatchRef.current = id as unknown as number;
    }
  }, [sessionId]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (geoWatchRef.current != null && navigator.geolocation.clearWatch) {
        try {
          navigator.geolocation.clearWatch(geoWatchRef.current);
        } catch {}
        geoWatchRef.current = null;
      }
    };
  }, []);

  const startMutation = useMutation({
    mutationFn: () => patrolApi.startPatrol({ society_id: selectedSocietyId }),
    onSuccess: (res: any) => {
      const session = res?.data?.data ?? res?.data;
      console.log("Patrol started successfully", session);
      setSessionId(String(session?.id ?? ""));
      setPatrolSession(session);
      sessionStartRef.current = session?.started_at ? new Date(session.started_at) : new Date();
      setSessionDuration("0:00");
      toast.success("Patrol session started");
      console.log("Patrol started, auto-opening camera and geolocation");
      startCamera().catch(() => {});
    },
    onError: async (e: any) => {
      const message = e?.response?.data?.message ?? "Failed to start patrol";
      console.log("Start patrol error", { message, status: e?.response?.status, data: e?.response?.data });
      if (e?.response?.status === 409) {
        toast.error("Active patrol already exists. Restoring session...");
        const activeResult = await activePatrolQuery.refetch();
        const activeSession = activeResult?.data?.data ?? null;
        if (activeSession) {
          setSessionId(String(activeSession.id));
          setPatrolSession(activeSession);
          sessionStartRef.current = activeSession.started_at ? new Date(activeSession.started_at) : new Date();
          setSessionDuration("0:00");
          if (activeSession.patrol_status === "ACTIVE") {
            startCamera().catch(() => {});
          }
        }
        return;
      }
      toast.error(message);
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (id: string) => patrolApi.resumePatrol(id),
    onSuccess: (res: any) => {
      const session = res?.data?.data ?? res?.data;
      console.log("Patrol resumed successfully", session);
      setSessionId(String(session?.id ?? ""));
      setPatrolSession(session);
      sessionStartRef.current = session?.started_at ? new Date(session.started_at) : new Date();
      setSessionDuration("0:00");
      toast.success("Patrol session resumed");
      startCamera().catch(() => {});
    },
    onError: (e: any) => {
      const message = e?.response?.data?.message ?? "Failed to resume patrol";
      console.log("Resume patrol error", { message, status: e?.response?.status, data: e?.response?.data });
      toast.error(message);
    },
  });

  const scanMutation = useMutation({
    mutationFn: async (payload: string) => {
      return patrolApi.submitScan(sessionId!, {
        qr_payload: payload,
        latitude: geoCoords?.latitude,
        longitude: geoCoords?.longitude,
        accuracy: geoCoords?.accuracy || undefined,
        device_fingerprint: navigator.userAgent,
      });
    },
    onSuccess: (res: any) => {
      const result = res?.data?.data ?? res?.data ?? res;
      setScanResult(result);
      setScanError(null);
      setScanMessage(`✓ Scan accepted: ${String(result?.point_label ?? "checkpoint")} (${String(result?.completion_pct ?? 0)}% complete)`);
      setPatrolSession((prev) => ({
        ...prev,
        scanned_points: result?.scanned_points ?? prev?.scanned_points,
        completion_pct: result?.completion_pct ?? prev?.completion_pct,
      }));
      qc.invalidateQueries({ queryKey: ["patrol-dashboard"] });
      qc.invalidateQueries({ queryKey: ["fraud-flags"] });
      setQrPayload("");
      setIsScanning(false);
    },
    onError: (e: any) => {
      const message = e?.response?.data?.message ?? "Scan failed";
      setScanError(message);
      setScanMessage("✗ Scan failed");
      toast.error(message);
      setIsScanning(false);
    },
  });


  const endMutation = useMutation({
    mutationFn: () => {
      console.log("Current Session:", patrolSession);
      console.log("Session ID:", sessionId);
      return patrolApi.endPatrol(sessionId!);
    },
    onSuccess: () => {
      toast.success("Patrol session ended");
      qc.invalidateQueries({ queryKey: ["patrol-dashboard"] });
      qc.invalidateQueries({ queryKey: ["active-patrol", selectedSocietyId] });
      setSessionId(null);
      setPatrolSession(null);
      setScanResult(null);
      setScanMessage("Ready to scan patrol QR checkpoint");
      setScanError(null);
      stopCamera();
      sessionStartRef.current = null;
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? "Failed to end patrol"),
  });

  const stopCamera = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  };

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

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    try {
      const jsQR = (await import("jsqr")).default;
      const code = jsQR(imgData.data, imgData.width, imgData.height);
      if (code?.data) {
        const payload = code.data.trim();
        setQrPayload(payload);
        setScanMessage("QR detected — submitting scan...");
        stopCamera();
        scanMutation.mutate(payload);
        return;
      }
    } catch {
      // ignore scan library errors and continue
    }

    animFrameRef.current = requestAnimationFrame(scanFrame);
  };

  const startCamera = async (status?: string) => {
    const resolvedSession = patrolSession ?? activePatrolQuery.data ?? null;
    const patrolStatus = status ?? resolvedSession?.patrol_status;
    if (patrolStatus !== "ACTIVE") {
      toast.error("Scanner is only available when the patrol is active.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      const msg = window.isSecureContext === false
        ? "Camera requires HTTPS or localhost. Open the app over https:// and retry, or use manual QR entry below."
        : "Camera not supported in this browser. Use manual QR entry below.";
      setScanError(msg);
      toast.error(msg);
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
      } catch (err: any) {
        // Rear-camera constraint not satisfiable — retry with any available camera.
        if (err?.name === "OverconstrainedError" || err?.name === "NotFoundError") {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        } else {
          throw err;
        }
      }

      const video = videoRef.current;
      if (!video) {
        // Element not mounted yet — stop the stream so the camera isn't left on.
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      video.srcObject = stream;
      await video.play();
      setIsScanning(true);
      setScanMessage("Point the camera at a patrol QR checkpoint");
      setScanError(null);
      animFrameRef.current = requestAnimationFrame(scanFrame);
      console.log("Camera started for scanning");
    } catch (err: any) {
      const name = err?.name ?? "";
      const msg =
        name === "NotAllowedError" ? "Camera permission denied. Enable it in your browser settings, or use manual QR entry below."
        : name === "NotFoundError" ? "No camera found on this device. Use manual QR entry below."
        : name === "NotReadableError" ? "Camera is in use by another app. Close it and retry."
        : name === "OverconstrainedError" ? "No camera matched the requested settings. Use manual QR entry below."
        : "Unable to start the camera. Use manual QR entry below.";
      setScanError(msg);
      toast.error(msg);
      console.log("Camera start error:", name, err);
    }
  };

  const handleManualSubmit = () => {
    const payload = qrPayload.trim();
    if (!payload) return;
    setScanMessage("Submitting manual QR payload...");
    setScanError(null);
    console.log("Submitting manual QR payload:", payload, "geo:", geoCoords);
    scanMutation.mutate(payload);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-sm text-slate-400">Visitor & Security / Security Patrol</p>
            <h1 className="text-3xl font-bold text-white">Patrol Monitoring</h1>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-white tabular-nums">{currentTime}</div>
            <p className="text-sm text-slate-400">Real-time Security Operations</p>
          </div>
        </div>
      </div>

      {!sessionId ? (
        <div className="flex items-center justify-center min-h-[70vh]">
          <Card className="p-12 flex flex-col items-center gap-6 max-w-sm mx-auto bg-white shadow-2xl rounded-2xl">
            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center">
              <Play size={48} className="text-blue-600" />
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Start Patrol Session</h2>
              <p className="text-gray-600 text-sm mb-1">No active patrol session.</p>
              <p className="text-gray-500 text-xs">Begin scanning QR checkpoints to verify patrol route.</p>
            </div>
            <button
              onClick={() => startMutation.mutate()}
              disabled={!selectedSocietyId || startMutation.isPending}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-3 text-sm font-bold text-white hover:shadow-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 w-full transition-all duration-200"
            >
              {startMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Starting...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Play size={16} />
                  Start Patrol Session
                </span>
              )}
            </button>
            {!selectedSocietyId && <p className="mt-2 text-xs text-red-600 font-semibold">Please select a society before starting patrol.</p>}
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Status Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* GPS Card */}
            <Card className="p-5 bg-white rounded-xl shadow-lg border-l-4 border-l-green-500">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">GPS Status</p>
                  <div className="mt-3">
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${
                        geoStatus === "ok"
                          ? "bg-green-100 text-green-700"
                          : geoStatus === "acquiring"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${
                          geoStatus === "ok" ? "bg-green-500" : geoStatus === "acquiring" ? "bg-yellow-500" : "bg-red-500"
                        }`}
                      />
                      {geoStatus === "ok" ? "Connected" : geoStatus === "acquiring" ? "Acquiring..." : "Disconnected"}
                    </div>
                  </div>
                  {geoCoords && (
                    <div className="mt-3 space-y-1 text-xs">
                      <p className="text-slate-600">
                        <span className="font-semibold">Lat:</span> {geoCoords.latitude.toFixed(6)}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-semibold">Lon:</span> {geoCoords.longitude.toFixed(6)}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-semibold">Acc:</span> ±{Math.round(geoCoords.accuracy)}m
                      </p>
                    </div>
                  )}
                </div>
                <Navigation size={24} className="text-green-500" />
              </div>
            </Card>

            {/* Session Status Card */}
            <Card className="p-5 bg-white rounded-xl shadow-lg border-l-4 border-l-blue-500">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Patrol Session</p>
                  <div className="mt-3">
                      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${
                        patrolSession?.patrol_status === "PAUSED"
                          ? "bg-yellow-100 text-yellow-700"
                          : patrolSession?.patrol_status === "ACTIVE"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-slate-100 text-slate-700"
                      }`}>
                        <div className={`w-2 h-2 rounded-full ${
                          patrolSession?.patrol_status === "PAUSED"
                            ? "bg-yellow-500"
                            : patrolSession?.patrol_status === "ACTIVE"
                            ? "bg-blue-500 animate-pulse"
                            : "bg-slate-500"
                        }`} />
                        {patrolSession?.patrol_status ?? "UNKNOWN"}
                      </div>
                    <p className="text-slate-600">
                      <span className="font-semibold">Duration:</span> {sessionDuration}
                    </p>
                  </div>
                </div>
                <CheckCircle size={24} className="text-blue-500" />
              </div>
            </Card>

            {/* Progress Card */}
            <Card className="p-5 bg-white rounded-xl shadow-lg border-l-4 border-l-purple-500">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Progress</p>
                  <div className="mt-3">
                    <div className="text-3xl font-bold text-purple-600">{patrolSession?.completion_pct ?? 0}%</div>
                  </div>
                  <div className="mt-3 space-y-1 text-xs">
                    <p className="text-slate-600">
                      <span className="font-semibold">Scanned:</span> {patrolSession?.scanned_points ?? 0} / {patrolSession?.total_points ?? 0}
                    </p>
                  </div>
                </div>
                <BadgeCheck size={24} className="text-purple-500" />
              </div>
            </Card>

            {/* Fraud Alerts Card */}
            <Card className="p-5 bg-white rounded-xl shadow-lg border-l-4 border-l-red-500">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Fraud Alerts</p>
                  <div className="mt-3">
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${
                        fraudCount > 0 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full ${fraudCount > 0 ? "bg-red-500" : "bg-green-500"}`} />
                      {fraudCount > 0 ? "Detected" : "None"}
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 text-xs">
                    <p className="text-slate-600">
                      <span className="font-semibold">Count:</span> {fraudCount}
                    </p>
                  </div>
                </div>
                <AlertTriangle size={24} className={fraudCount > 0 ? "text-red-500" : "text-green-500"} />
              </div>
            </Card>
          </div>

          {/* Main Content: Scanner + Checkpoint Details */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left: Scanner (2 cols on desktop) */}
            <div className="lg:col-span-2 space-y-6">
              {/* Camera Scanner */}
              <Card className="p-6 bg-white rounded-xl shadow-lg">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-bold text-gray-900">QR Scanner</h2>
                    <p className="text-sm text-gray-500">Camera or manual payload</p>
                  </div>
                  <button
                    onClick={() => (isScanning ? stopCamera() : startCamera())}
                    type="button"
                    disabled={!scannerEnabled}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-sm font-semibold text-white hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Camera size={16} />
                    {isScanning ? "Stop Scanner" : "Start Scanner"}
                  </button>
                </div>

                <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-black/5 mb-4">
                  {/* Video is ALWAYS mounted so videoRef.current is available the moment
                      getUserMedia() resolves. The idle placeholder is overlaid on top. */}
                  <video ref={videoRef} className="h-96 w-full object-cover bg-black" playsInline muted />
                  {!isScanning && (
                    <div className="absolute inset-0 flex h-96 w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-gray-50 to-gray-100 text-center text-sm text-gray-500">
                      <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-white shadow-md">
                        <Camera size={40} className="text-gray-400" />
                      </div>
                      <p className="font-medium">Camera preview will appear here</p>
                      <p className="text-xs text-gray-400">Tap Start Scanner and point at a patrol QR checkpoint.</p>
                    </div>
                  )}
                </div>

                <canvas ref={canvasRef} className="hidden" />

                <div
                  className={`rounded-xl border p-4 text-sm ${
                    scanError
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <p className="font-semibold mb-1">Status</p>
                  <p>{scanMessage}</p>
                  {scanError && <p className="mt-1 text-xs font-semibold text-red-600">Error: {scanError}</p>}
                </div>
              </Card>

              {/* Manual Payload */}
              <Card className="p-6 bg-white rounded-xl shadow-lg">
                <div className="mb-4">
                  <h2 className="font-bold text-gray-900">Manual QR Payload</h2>
                  <p className="text-sm text-gray-500">Paste payload if camera unavailable</p>
                </div>
                <textarea
                  className="min-h-[140px] w-full resize-none rounded border border-gray-200 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Paste QR payload here..."
                  value={qrPayload}
                  onChange={(e) => setQrPayload(e.target.value)}
                />
                <button
                  onClick={handleManualSubmit}
                  disabled={!qrPayload.trim() || scanMutation.isPending || !scannerEnabled}
                  className="mt-4 w-full rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:shadow-lg disabled:opacity-50 transition-all"
                >
                  {scanMutation.isPending ? "Submitting..." : "Submit Manual Payload"}
                </button>
              </Card>
            </div>

            {/* Right: Checkpoint Details + Session Control */}
            <div className="space-y-6">
              {/* Last Checkpoint */}
              {scanResult ? (
                <Card className="p-6 bg-white rounded-xl shadow-lg border-l-4 border-l-green-500">
                  <h2 className="font-bold text-gray-900 mb-4">Last Scan Result</h2>
                  <div className="space-y-3">
                    <div className="rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Checkpoint</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">{String(scanResult.point_label ?? "—")}</p>
                      <p className="text-xs text-slate-600 mt-1">
                        {String(scanResult.block_name ?? "")} • Floor {String(scanResult.floor_number ?? "—")}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">GPS Verification</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            scanResult.geo_verified ? "bg-green-500" : "bg-red-500"
                          }`}
                        />
                        <p className="text-sm font-semibold text-slate-900">
                          {scanResult.geo_verified ? "Verified" : "Outside Radius"}
                        </p>
                      </div>
                      {scanResult.distance_meters != null && (
                        <p className="text-xs text-slate-600 mt-2">
                          Distance: {Number(scanResult.distance_meters).toFixed(1)}m
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 p-4">
                      <p className="text-xs uppercase tracking-wide text-purple-600 font-semibold">Completion</p>
                      <p className="mt-1 text-2xl font-bold text-purple-600">
                        {String(scanResult.completion_pct ?? 0)}%
                      </p>
                    </div>

                    <div className="rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Timestamp</p>
                      <p className="text-xs text-slate-700 mt-1 font-mono">
                        {String(scanResult.scanned_at ?? scanResult.created_at ?? "—")}
                      </p>
                    </div>
                  </div>
                </Card>
              ) : (
                <Card className="p-6 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl shadow-lg border-2 border-dashed border-slate-300">
                  <div className="flex items-center justify-center gap-3 text-slate-500">
                    <MapPin size={20} />
                    <p className="text-sm font-medium">Scan a checkpoint to see details</p>
                  </div>
                </Card>
              )}

              {/* End Patrol Button */}
              <div className="space-y-3">
                {canEndPatrol ? (
                  <button
                    onClick={() => endMutation.mutate()}
                    disabled={endMutation.isPending}
                    className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-red-300 bg-white px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 transition-all shadow-md"
                  >
                    <Square size={16} />
                    {endMutation.isPending ? "Ending..." : "End Patrol Session"}
                  </button>
                ) : null}
              </div>

              {/* Live GPS Display */}
              <Card className="p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl shadow-lg text-white">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-sm uppercase tracking-wider">Live GPS</h3>
                  <div
                    className={`w-3 h-3 rounded-full ${geoStatus === "ok" ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
                  />
                </div>
                <div className="space-y-3 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Latitude</span>
                    <span className="text-white">{geoCoords?.latitude.toFixed(6) ?? "—"}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-700 pt-3">
                    <span className="text-slate-400">Longitude</span>
                    <span className="text-white">{geoCoords?.longitude.toFixed(6) ?? "—"}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-700 pt-3">
                    <span className="text-slate-400">Accuracy</span>
                    <span className="text-white">{geoCoords ? `±${Math.round(geoCoords.accuracy)}m` : "—"}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-700 pt-3">
                    <span className="text-slate-400">Status</span>
                    <span
                      className={`font-bold ${
                        geoStatus === "ok"
                          ? "text-green-400"
                          : geoStatus === "acquiring"
                          ? "text-yellow-400"
                          : "text-red-400"
                      }`}
                    >
                      {geoStatus === "ok" ? "CONNECTED" : geoStatus === "acquiring" ? "ACQUIRING" : "OFFLINE"}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
