import { http } from "@ams/utils";

export const patrolApi = {
  // QR Points
  getQrPoints:       (params?: Record<string, unknown>) => http.get("/patrol/qr-points", { params }),
  createQrPoint:     (data: Record<string, unknown>) => http.post("/patrol/qr-points", data),
  regenerateQrPoint: (id: string, params?: Record<string, unknown>) => http.put(`/patrol/qr-points/${id}/regenerate`, {}, { params }),

  // Sessions
  startPatrol: (data?: Record<string, unknown>) => http.post("/patrol/sessions", data),
  submitScan:  (sessionId: string, data: Record<string, unknown>) => http.post(`/patrol/sessions/${sessionId}/scan`, data),
  pausePatrol:  (sessionId: string) => http.put(`/patrol/sessions/${sessionId}/pause`, {}),
  resumePatrol: (sessionId: string) => http.put(`/patrol/sessions/${sessionId}/resume`, {}),
  endPatrol:   (sessionId: string) => http.put(`/patrol/sessions/${sessionId}/end`, {}),
  getScanLogs: (sessionId: string) => http.get(`/patrol/sessions/${sessionId}/logs`),
  getPatrolSession: (sessionId: string) => http.get(`/patrol/sessions/${sessionId}`),
  getActivePatrol: (params?: Record<string, unknown>) => http.get(`/patrol/sessions/active`, { params }),

  // Admin
  getDashboard:  (params?: Record<string, unknown>) => http.get("/patrol/dashboard", { params }),
  getHistory:    (params?: Record<string, unknown>) => http.get("/patrol/history", { params }),
  getFraudFlags: (params?: Record<string, unknown>) => http.get("/patrol/fraud-flags", { params }),
};
