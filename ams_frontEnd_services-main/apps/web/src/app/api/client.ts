import type { ApiListParams, AuditLog, Block, DashboardMetrics, LoginRequest, LoginResponse, ResourceRecord } from "@ams/api-types";

export type RoleDefinition = {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
  is_system: boolean;
  society_id?: number;
  created_at?: string;
};

export type RoleUser = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login_at?: string | null;
};
import { DEMO_SOCIETIES } from "@ams/constants";
import { clearTokens, getRefreshToken, http, normalizeList, normalizeTotal, setTokens, setSocietyId, clearSocietyId } from "@ams/utils";

export const authApi = {
  async login(payload: LoginRequest) {
    const { data } = await http.post<LoginResponse>("/auth/login", payload);
    setTokens(data.access_token, data.refresh_token);
    if (data.user?.society_id) {
      setSocietyId(data.user.society_id);
    }
    return data;
  },
  async me() {
    const { data } = await http.get<{ data: LoginResponse["user"] }>("/auth/me");
    return data.data;
  },
  async logout() {
    const refresh_token = getRefreshToken();
    try {
      if (refresh_token) {
        await http.post("/auth/logout", { refresh_token });
      }
    } finally {
      clearTokens();
      clearSocietyId();
    }
  }
};

export type Society = {
  society_id: number;
  society_name: string;
  city?: string;
  state?: string;
  is_active?: boolean;
};

export const scopeApi = {
  async societies(): Promise<Society[]> {
    try {
      const { data } = await http.get<Society[]>("/societies");
      const list = Array.isArray(data) ? data : (data as { data?: Society[] }).data ?? [];
      if (list.length > 0) return list;
    } catch {
      // fall through to DEMO_SOCIETIES
    }
    return DEMO_SOCIETIES;
  },
  async blocks(societyId?: number) {
    if (!societyId) return [] as Block[];
    const { data } = await http.get("/blocks", { params: { society_id: societyId } });
    return normalizeList(data) as Block[];
  }
};

export const vehiclesApi = {
  async list(societyId?: number) {
    const { data } = await http.get<Record<string, unknown>[]>("/vehicles", {
      params: societyId ? { society_id: societyId } : {}
    });
    return Array.isArray(data) ? data : (data as { data?: Record<string, unknown>[] }).data ?? [];
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await http.post<Record<string, unknown>>("/vehicles", payload);
    return data;
  }
};

export const petsApi = {
  async list(societyId?: number) {
    const { data } = await http.get<Record<string, unknown>[]>("/pets", {
      params: societyId ? { society_id: societyId } : {}
    });
    return Array.isArray(data) ? data : (data as { data?: Record<string, unknown>[] }).data ?? [];
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await http.post<Record<string, unknown>>("/pets", payload);
    return data;
  }
};

export type ResidentQRScanResult = {
  resident_id: string;
  full_name: string;
  mobile_primary: string | null;
  resident_type: "OWNER" | "TENANT" | "FAMILY";
  unit_number: string;
  block_name: string;
  society_name: string;
  move_in_date: string | null;
  is_active: boolean;
  owner: {
    resident_id: string;
    full_name: string;
    mobile_primary: string | null;
  } | null;
};

export const residentsExtApi = {
  async moveOut(id: string, payload: { move_out_date?: string }) {
    const { data } = await http.put<Record<string, unknown>>(`/residents/${id}/move-out`, payload);
    return data;
  },
  async getQR(id: string) {
    const { data } = await http.get<Record<string, unknown>>(`/residents/${id}/qr`);
    return data;
  },
  async verifyResidentQR(token: string): Promise<ResidentQRScanResult> {
    const { data } = await http.get<{ success: boolean; data: ResidentQRScanResult }>("/residents/qr/verify", { params: { token } });
    return data.data;
  },
};

export type DashboardStats = {
  total_units: number;
  occupied_units: number;
  vacant_units: number;
  occupancy_pct: number;
  total_residents: number;
  total_owners: number;
  total_tenants: number;
  total_members: number;
  total_occupants: number;
  active_leases: number;
  parking_occupied: number;
  open_complaints: number;
  pending_payments: number;
  visitors_today: number;
  active_staff: number;
  blocks_count: number;
  avg_occupancy_per_unit: number;
};

export type SosAlert = {
  id: string | number;
  alert_type: string;
  description?: string | null;
  status: string;
  created_at: string;
  acknowledged_at?: string | null;
  unit_number?: string | null;
  resident_name?: string | null;
};

export type AlertItem = {
  type: string;
  label: string;
  unit_number?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
};

export type AlertBucket = {
  count: number;
  items: AlertItem[];
};

export type ActivityEvent = {
  event_type: string;
  label: string;
  unit_number?: string | null;
  sub_type?: string | null;
  timestamp?: string | null;
};

export type BlockPerf = {
  block_id: number;
  block_name: string;
  total_units: number;
  occupied_units: number;
  vacant_units: number;
  total_residents: number;
  total_vehicles: number;
  open_complaints: number;
};

export type VisitorQueueItem = {
  id: string;
  visitor_name: string;
  visitor_type?: string | null;
  visitor_mobile?: string | null;
  purpose?: string | null;
  unit_number?: string | null;
  created_at: string;
};

export type CommandCenterData = {
  top_section: {
    sos_count: number;
    sos_alerts: SosAlert[];
    emergency_events: number;
    security_incidents: number;
    open_complaints: number;
    visitor_waiting: number;
    active_visitors: number;
  };
  society_overview: {
    total_units: number;
    occupied_units: number;
    vacant_units: number;
    total_residents: number;
    total_owners: number;
    total_tenants: number;
    total_vehicles: number;
    total_pets: number;
    total_parking_slots: number;
    parking_occupied: number;
    parking_occupancy_pct: number;
    occupancy_pct: number;
  };
  alert_center: {
    total: number;
    critical: AlertBucket;
    high: AlertBucket;
    medium: AlertBucket;
    low: AlertBucket;
  };
  health_score: {
    score: number;
    grade: "Excellent" | "Good" | "Average" | "Poor";
    components: {
      complaint_health: number;
      vacancy_health: number;
      parking_health: number;
      lease_health: number;
      security_health: number;
    };
  };
  activity_feed: ActivityEvent[];
  block_performance: BlockPerf[];
  visitor_queue: {
    pending_count: number;
    visitors: VisitorQueueItem[];
  };
};

export type ResidentViewData = {
  view_type: 'OWNER_ACTIVE' | 'OWNER_RENTED_OUT' | 'TENANT';
  resident: {
    resident_id: string;
    full_name: string;
    email?: string | null;
    mobile_primary?: string | null;
    move_in_date?: string | null;
    resident_type: string;
    is_active: boolean;
  };
  unit: {
    unit_id: number;
    unit_number?: string | null;
    unit_type?: string | null;
    block_name?: string | null;
    occupancy_status?: string | null;
  };
  lease?: {
    id: string;
    lease_start?: string | null;
    lease_end?: string | null;
    monthly_rent?: number | null;
    security_deposit?: number | null;
    status?: string | null;
  } | null;
  tenant?: {
    resident_id: string;
    full_name: string;
    email?: string | null;
    mobile_primary?: string | null;
    move_in_date?: string | null;
    is_active: boolean;
  } | null;
  owner?: {
    resident_id: string;
    full_name: string;
    email?: string | null;
    mobile_primary?: string | null;
  } | null;
};

export const dashboardApi = {
  async residentView(): Promise<ResidentViewData> {
    const { data } = await http.get<{ data: ResidentViewData }>('/dashboard/resident-view');
    return data.data;
  },
  async staffView(): Promise<any> {
    const { data } = await http.get<{ data: any }>('/dashboard/staff-view');
    return data.data;
  },
  async stats(societyId?: number): Promise<DashboardStats> {
    const { data } = await http.get<DashboardStats>("/dashboard/stats", {
      params: societyId ? { society_id: societyId } : {}
    });
    return data;
  },
  async commandCenter(societyId?: number): Promise<CommandCenterData> {
    const { data } = await http.get<{ data: CommandCenterData }>("/dashboard/command-center", {
      params: societyId ? { society_id: societyId } : {}
    });
    return data.data;
  },
  async metrics(params: ApiListParams) {
    const { data } = await http.get<{ data: DashboardMetrics }>("/dashboard/metrics", { params: { period: params.period ?? "month" } });
    return data.data;
  },
  async overview(params: ApiListParams) {
    const societyId = params.society_id ?? 1;
    const [units, residents, visitors, complaints, invoices, staff, assets, amenities] = await Promise.allSettled([
      http.get("/units", { params: { society_id: societyId, page: 1, page_size: 99999 } }),
      http.get("/residents", { params: { society_id: societyId, page: 1, page_size: 99999 } }),
      http.get("/visitors", { params: { society_id: societyId, page: 1, page_size: 99999 } }),
      http.get("/complaints", { params: { society_id: societyId, page: 1, page_size: 99999 } }),
      http.get("/invoices", { params: { society_id: societyId, page: 1, pageSize: 99999 } }),
      http.get("/staff", { params: { society_id: societyId, page: 1, page_size: 99999 } }),
      http.get("/assets", { params: { society_id: societyId, page: 1, page_size: 99999 } }),
      http.get("/amenities", { params: { society_id: societyId, page: 1, page_size: 99999 } })
    ]);

    const unwrap = (result: PromiseSettledResult<{ data: unknown }>) => result.status === "fulfilled" ? result.value.data : [];
    return {
      units: normalizeList<ResourceRecord>(unwrap(units)),
      residents: normalizeList<ResourceRecord>(unwrap(residents)),
      visitors: normalizeList<ResourceRecord>(unwrap(visitors)),
      complaints: normalizeList<ResourceRecord>(unwrap(complaints)),
      invoices: normalizeList<ResourceRecord>(unwrap(invoices)),
      staff: normalizeList<ResourceRecord>(unwrap(staff)),
      assets: normalizeList<ResourceRecord>(unwrap(assets)),
      amenities: normalizeList<ResourceRecord>(unwrap(amenities)),
      totals: {
        visitors: normalizeTotal(unwrap(visitors)),
        complaints: normalizeTotal(unwrap(complaints)),
        invoices: normalizeTotal(unwrap(invoices))
      }
    };
  }
};

export const usersApi = {
  async list(params: ApiListParams) {
    const { data } = await http.get<ResourceRecord[]>("/users", { params });
    return data;
  },
  async auditLogs(params: ApiListParams) {
    const { data } = await http.get<AuditLog[]>("/audit-logs", { params });
    return data;
  }
};

export const rolesApi = {
  async list(societyId?: number): Promise<RoleDefinition[]> {
    const { data } = await http.get<{ data: RoleDefinition[] }>("/roles", {
      params: societyId ? { society_id: societyId } : {}
    });
    return data.data ?? [];
  },
  async create(payload: { name: string; description?: string; permissions: string[] }): Promise<RoleDefinition> {
    const { data } = await http.post<{ data: RoleDefinition }>("/roles", payload);
    return data.data;
  },
  async update(id: string, payload: { name?: string; description?: string; permissions?: string[] }): Promise<RoleDefinition> {
    const { data } = await http.put<{ data: RoleDefinition }>(`/roles/${id}`, payload);
    return data.data;
  },
  async remove(id: string): Promise<void> {
    await http.delete(`/roles/${id}`);
  },
  async listUsers(roleId: string, societyId?: number): Promise<RoleUser[]> {
    const { data } = await http.get<{ data: { users: RoleUser[] } }>(`/roles/${roleId}/users`, {
      params: societyId ? { society_id: societyId } : {}
    });
    return data.data?.users ?? [];
  },
  async createUser(roleId: string, payload: { full_name: string; email: string; password: string; mobile?: string; society_id?: number; resident_id?: string; staff_id?: string }): Promise<RoleUser> {
    const { data } = await http.post<{ data: RoleUser }>(`/roles/${roleId}/users`, payload);
    return data.data;
  },
  async listResidentsByType(societyId: number, residentType: 'OWNER' | 'TENANT', isActive = true): Promise<any[]> {
    const { data } = await http.get('/residents', {
      params: { society_id: societyId, resident_type: residentType, is_active: isActive, page: 1, page_size: 999 }
    });
    return (data as any)?.data ?? (Array.isArray(data) ? data : []);
  },
  async listUnits(societyId: number): Promise<any[]> {
    const { data } = await http.get('/units', {
      params: { society_id: societyId, page: 1, page_size: 999 }
    });
    return (data as any)?.data ?? (Array.isArray(data) ? data : []);
  },
  async listUnitResidents(unitId: number): Promise<any[]> {
    const { data } = await http.get('/residents', {
      params: { unit_id: unitId, is_active: true, page: 1, page_size: 50 }
    });
    return (data as any)?.data ?? (Array.isArray(data) ? data : []);
  },
  async listInactiveOwners(societyId: number): Promise<any[]> {
    const { data } = await http.get('/residents/inactive-owners', {
      params: { society_id: societyId }
    });
    return (data as any)?.data ?? (Array.isArray(data) ? data : []);
  },
  async listInactiveOwnersOccupied(societyId: number): Promise<any[]> {
    const { data } = await http.get('/residents/inactive-owners', {
      params: { society_id: societyId, occupied: true }
    });
    return (data as any)?.data ?? (Array.isArray(data) ? data : []);
  },
  async listTenantsForOwner(ownerId: string): Promise<any[]> {
    const { data } = await http.get(`/residents/${ownerId}/tenants`);
    return (data as any)?.data ?? (Array.isArray(data) ? data : []);
  },
  async createStaffWithUser(payload: {
    full_name: string;
    email: string;
    mobile: string;
    password: string;
    role_id: string;
    society_id?: number;
    designation?: string;
    department?: string;
    shift?: string;
    reporting_to?: string;
    is_staff_admin?: boolean;
  }): Promise<{ staff: any; user: any }> {
    const { data } = await http.post<{ data: { staff: any; user: any } }>('/staff/with-user', payload);
    return data.data;
  },
  async createTenantWithUser(roleId: string, payload: {
    owner_resident_id: string;
    full_name: string;
    email: string;
    mobile: string;
    password: string;
    move_in_date?: string;
    society_id?: number;
  }): Promise<{ resident: any; user: any }> {
    const { data } = await http.post<{ data: { resident: any; user: any } }>(
      '/residents/tenant-with-user',
      { ...payload, role_id: roleId }
    );
    return data.data;
  }
};

export const searchApi = {
  async search(q: string, societyId?: number) {
    const { data } = await http.get<{
      residents: Record<string, unknown>[];
      units: Record<string, unknown>[];
      complaints: Record<string, unknown>[];
    }>("/search", { params: { q, ...(societyId ? { society_id: societyId } : {}) } });
    return data;
  }
};

export const unitsApi = {
  heatmap: (societyId?: number) =>
    http.get<{ society_id: number; blocks: Record<string, unknown>[] }>("/units/heatmap", {
      params: societyId ? { society_id: societyId } : {}
    }),
};

export function resourceApi(endpoint: string) {
  return {
    async list(params: ApiListParams) {
      const { data } = await http.get<unknown>(endpoint, { params });
      return normalizeList<ResourceRecord>(data);
    },
    async create(payload: ResourceRecord) {
      const { data } = await http.post<ResourceRecord>(endpoint, payload);
      return data;
    },
    async update(id: string | number, payload: ResourceRecord) {
      const { data } = await http.put<ResourceRecord>(`${endpoint}/${id}`, payload);
      return data;
    },
    async remove(id: string | number) {
      await http.delete(`${endpoint}/${id}`);
    }
  };
}
