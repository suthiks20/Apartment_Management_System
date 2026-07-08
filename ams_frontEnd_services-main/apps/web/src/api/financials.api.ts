import { http } from "@ams/utils";

const INVOICE_QUERY_KEYS = ["page", "pageSize", "society_id", "unit_id", "resident_id", "status", "billing_period", "date_from", "date_to"];
const PAYMENT_QUERY_KEYS = ["page", "pageSize", "society_id", "unit_id", "resident_id", "payment_mode", "status", "date_from", "date_to"];
const EXPENSE_QUERY_KEYS = ["page", "pageSize", "society_id", "status", "category_id", "date_from", "date_to"];
const DASHBOARD_QUERY_KEYS = ["society_id"];

function sanitizeParams(params?: Record<string, unknown>, allowedKeys?: string[]) {
  if (!params) return {};

  return Object.fromEntries(
    Object.entries(params).filter(([key, value]) => {
      if (allowedKeys && !allowedKeys.includes(key)) return false;
      return value !== undefined && value !== null && value !== "";
    })
  );
}

function normalizeInvoiceLineItem(item: unknown) {
  if (!item || typeof item !== "object") return null;

  const record = item as Record<string, unknown>;
  const maintenanceHeadId = String(record.maintenance_head_id ?? record.maintenanceHeadId ?? "").trim();
  const description = String(record.description ?? "").trim();
  const quantity = Number(record.quantity ?? record.qty);
  const rate = Number(record.rate);
  const gstRate = Number(
  record.gst_rate ??
  record.gstRate ??
  record.gst_percentage ??
  record.gstPercentage ??
  record.gst_percent ??
  record.gst ??
  0
);

  if (!maintenanceHeadId || !description || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(rate) || rate < 0) {
    return null;
  }
  console.log("NORMALIZED ITEM", {
  maintenance_head_id: maintenanceHeadId,
  description,
  quantity,
  rate,
  gstRate,
});
  return {
    maintenance_head_id: maintenanceHeadId,
    description,
    quantity,
    rate,
    gst_rate: Number.isFinite(gstRate) ? gstRate : 0,
  };
}

function normalizeInvoicePayload(payload?: Record<string, unknown>) {
  const unitId = Number(payload?.unit_id ?? payload?.unitId);
  const residentId = String(payload?.resident_id ?? payload?.residentId ?? "").trim();
  const billingPeriod = String(payload?.billing_period ?? payload?.billingPeriod ?? "").trim().toUpperCase();
  const invoiceDate = String(payload?.invoice_date ?? payload?.invoiceDate ?? "").slice(0, 10);
  const dueDate = String(payload?.due_date ?? payload?.dueDate ?? payload?.invoice_date ?? payload?.invoiceDate ?? "").slice(0, 10);
  const penaltyAmount = Number(payload?.penalty_amount ?? payload?.penaltyAmount ?? 0);
  const lineItemsSource = Array.isArray(payload?.line_items ?? payload?.lineItems)
    ? ((payload?.line_items ?? payload?.lineItems) as Array<Record<string, unknown>>)
    : [];
  const lineItems = lineItemsSource.map(normalizeInvoiceLineItem).filter(Boolean);

  const normalized: Record<string, unknown> = {
    unit_id: Number.isFinite(unitId) && unitId > 0 ? unitId : undefined,
    resident_id: residentId || undefined,
    billing_period: billingPeriod || undefined,
    invoice_date: invoiceDate || undefined,
    due_date: dueDate || undefined,
    line_items: lineItems.length > 0 ? lineItems : undefined,
  };

  if (penaltyAmount > 0) {
    normalized.penalty_amount = penaltyAmount;
  }

  return Object.fromEntries(Object.entries(normalized).filter(([, value]) => value !== undefined));
}

async function getAllPagedRows(endpoint: string, params?: Record<string, unknown>, allowedKeys?: string[]) {
  const rows: Array<Record<string, unknown>> = [];
  let page = 1;

  while (true) {
    const response = await http.get(endpoint, {
      params: {
        ...sanitizeParams(params, allowedKeys),
        page,
        pageSize: 99999,
      },
    });

    const payload = (response as { data?: { data?: Array<Record<string, unknown>>; meta?: { pagination?: { total_pages?: number } } } } | undefined)?.data ?? response;
    const pageRows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
    rows.push(...pageRows);

    const paginationMeta = (payload as { meta?: { pagination?: { total_pages?: number } } } | undefined)?.meta?.pagination;
    const totalPages = Number(paginationMeta?.total_pages ?? 0);
    if (!totalPages || page >= totalPages) break;
    page += 1;
  }

  return rows;
}

export const financialsApi = {
  getInvoices: (params?: Record<string, unknown>) =>
    http.get("/invoices", {
      params: {
        ...sanitizeParams(params, INVOICE_QUERY_KEYS),
        society_id: params?.society_id,
      },
    }),
  getAllInvoices: (params?: Record<string, unknown>) => getAllPagedRows("/invoices", params, INVOICE_QUERY_KEYS),
  createInvoice: (data: Record<string, unknown>) => {
    const payload = normalizeInvoicePayload(data);
    console.log("INVOICE PAYLOAD", payload);

    return http.post("/invoices", payload, {
      params: {
        society_id: data.society_id,
      },
    }).catch((err) => {
      console.log(err.response?.data);
      throw err;
    });
  },
  updateInvoice: (id: number, data: Record<string, unknown>) => http.put(`/invoices/${id}`, data),
  getPenalties: (params?: Record<string, unknown>) =>
    http.get("/penalties", {
      params: sanitizeParams(params, ["society_id", "page", "pageSize", "status"]),
    }),
  createPenalty: (data: Record<string, unknown>) =>
    http.post("/penalties", data, {
      params: {
        society_id: data.society_id,
      },
    }),
  getPayments: (params?: Record<string, unknown>) => http.get("/payments", { params: sanitizeParams(params, PAYMENT_QUERY_KEYS) }),
  getExpenses: (params?: Record<string, unknown>) => http.get("/expenses", { params: sanitizeParams(params, EXPENSE_QUERY_KEYS) }),
  getAllExpenses: (params?: Record<string, unknown>) => getAllPagedRows("/expenses", params, EXPENSE_QUERY_KEYS),
  createExpense: (data: Record<string, unknown>) => http.post("/expenses", data),
  getExpenseCategories: (params?: Record<string, unknown>) => http.get("/expense-categories", { params: sanitizeParams(params, ["society_id"]) }),
  getMaintenanceHeads: (params?: Record<string, unknown>) => {
    const societyId = params?.society_id ?? params?.societyId;
    return http.get("/maintenance-heads", { params: { society_id: societyId } });
  },
  getFinanceDashboard: (params?: Record<string, unknown>) => http.get("/finance/dashboard", { params: sanitizeParams(params, DASHBOARD_QUERY_KEYS) }),
};
