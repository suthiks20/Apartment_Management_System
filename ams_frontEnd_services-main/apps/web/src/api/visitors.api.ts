import { http } from "@ams/utils";

export const visitorsApi = {
  // Visitors
  getAll:         (params?: Record<string, unknown>) => http.get("/visitors", { params }),
  getById:        (id: string) => http.get(`/visitors/${id}`),
  createVisitor:  (data: Record<string, unknown>) => http.post("/visitors", data),
  checkIn:        (id: string, data: Record<string, unknown>) => http.put(`/visitors/${id}/checkin`, data),
  checkOut:       (id: string, params?: Record<string, unknown>) => http.put(`/visitors/${id}/checkout`, {}, { params }),

  // Passes
  getPasses:      (params?: Record<string, unknown>) => http.get("/visitor-passes", { params }),
  addPass:        (data: Record<string, unknown>) => http.post("/visitor-passes", data),
  updatePass:      (id: string, data: Record<string, unknown>) => http.put(`/visitor-passes/${id}`, data),
  deactivatePass: (id: string) => http.put(`/visitor-passes/${id}/deactivate`, {}),
  checkInPass:    (id: string, data?: Record<string, unknown>) => http.post(`/visitor-passes/${id}/checkin`, data ?? {}),

  // Invites
  getInvites:     (params?: Record<string, unknown>) => http.get("/visitors/invites", { params }),
  createInvite:   (data: Record<string, unknown>) => http.post("/visitors/invites", data),
  revokeInvite:   (id: string) => http.put(`/visitors/invites/${id}/revoke`, {}),

  // Deliveries
  getDeliveries:   (params?: Record<string, unknown>) => http.get("/delivery-entries", { params }),
  addDelivery:     (data: Record<string, unknown>) => http.post("/delivery-entries", data),
  collectDelivery: (id: string, params?: Record<string, unknown>) => http.put(`/delivery-entries/${id}/delivered`, {}, { params }),

  // SOS Alerts
  getSosAlerts:   (params?: Record<string, unknown>) => http.get("/sos-alerts", { params }),
  createSosAlert: (data: Record<string, unknown>) => http.post("/sos-alerts", data),
  acknowledgeSos: (id: string, data?: Record<string, unknown>) => http.put(`/sos-alerts/${id}/acknowledge`, data ?? {}),
  resolveSos:     (id: string, data: Record<string, unknown>) => http.put(`/sos-alerts/${id}/resolve`, data),

  // Staff
  getStaff:                     (params?: Record<string, unknown>) => http.get("/staff", { params }),
  addStaff:                     (data: Record<string, unknown>) => http.post("/staff", data),
  deleteStaff:                  (id: string) => http.delete(`/staff/${id}`),
  getStaffAttendance:           (params?: Record<string, unknown>) => http.get("/staff/attendance", { params }),
  getStaffAttendanceSummary:    (params?: Record<string, unknown>) => http.get("/staff/attendance/summary", { params }),
  createStaffAttendance:        (data: Record<string, unknown>) => http.post("/staff/attendance", data),

  // Dashboard
  getDashboard:                 (params?: Record<string, unknown>) => http.get("/visitors/dashboard", { params }),

  // Client-side QR token decoder (no backend round-trip needed)
  verifyQrToken: (qrToken: string): { visitor_id?: string; pass_id?: string; society_id?: number; unit_id?: number | null; error?: string } => {
    try {
      const parts = qrToken.split(".");
      if (parts.length !== 3) {
        console.warn("verifyQrToken: invalid token format", qrToken);
        return { error: "invalid_format" };
      }

      const payloadB64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padding = payloadB64.length % 4 === 0 ? "" : "=".repeat(4 - (payloadB64.length % 4));
      const decodedPayload = atob(payloadB64 + padding);
      const payload = JSON.parse(decodedPayload);
      const now = Math.floor(Date.now() / 1000);

      if (payload.exp && payload.exp < now) {
        console.warn("verifyQrToken: token expired", { qrToken, payload });
        return { error: "expired", visitor_id: payload.visitor_id, pass_id: payload.pass_id, society_id: payload.society_id, unit_id: payload.unit_id ?? null };
      }

      return {
        visitor_id: payload.visitor_id,
        pass_id: payload.pass_id,
        society_id: payload.society_id,
        unit_id: payload.unit_id ?? null,
      };
    } catch (error) {
      console.warn("verifyQrToken: failed to decode token", { qrToken, error });
      return { error: "decode_failed" };
    }
  },
};
