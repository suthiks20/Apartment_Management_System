import { http } from '@ams/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AR = Record<string, any>;

function extractList(body: unknown): AR[] {
  if (!body) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b = body as any;
  if (Array.isArray(b))        return b;
  if (Array.isArray(b?.data))  return b.data;
  if (Array.isArray(b?.items)) return b.items;
  if (Array.isArray(b?.rows))  return b.rows;
  return [];
}

/**
 * @param societyId   — from ScopeProvider.selectedSocietyId
 * @param societyName — from ScopeProvider.society.society_name
 */
export async function fetchAmsContext(societyId: number, societyName = 'Unknown Society'): Promise<string> {
  const sid = societyId;
  const params = { society_id: sid, page: 1, page_size: 500 };

  console.log(`[AMS Copilot] Society: ${societyName} (id=${sid}) — fetching context…`);

  const [complaintsRes, residentsRes, visitorsRes, invoicesRes, staffRes] =
    await Promise.allSettled([
      http.get('/complaints/dashboard', { params: { society_id: sid } }),
      http.get('/residents',            { params }),
      http.get('/visitors',             { params }),
      http.get('/invoices',             { params }),
      http.get('/staff',                { params }),
    ]);

  // axios wraps HTTP body in .data — so value.data = { success, data:[...], pagination }
  const residentsRaw = residentsRes.status === 'fulfilled' ? residentsRes.value.data : null;
  const visitorsRaw  = visitorsRes.status  === 'fulfilled' ? visitorsRes.value.data  : null;
  const invoicesRaw  = invoicesRes.status  === 'fulfilled' ? invoicesRes.value.data  : null;
  const staffRaw     = staffRes.status     === 'fulfilled' ? staffRes.value.data     : null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const complaintsRaw: AR = complaintsRes.status === 'fulfilled' ? (complaintsRes.value.data as AR) : {};

  const residentList = extractList(residentsRaw);
  const visitorList  = extractList(visitorsRaw);
  const invoiceList  = extractList(invoicesRaw);
  const staffList    = extractList(staffRaw);

  // ── Diagnostic logs ──────────────────────────────────────────────────────
  console.log(
    `[AMS Copilot]\n` +
    `  Society: ${societyName}\n` +
    `  Residents: ${residentList.length}\n` +
    `  Visitors: ${visitorList.length}\n` +
    `  Invoices: ${invoiceList.length}\n` +
    `  Staff: ${staffList.length}`,
  );

  if (residentList.length > 0) {
    const first = residentList[0];
    console.log('[AMS Copilot] First resident field check:', JSON.stringify({
      full_name:      first.full_name,
      resident_type:  first.resident_type,
      unit_number:    first.unit_number,
      block_name:     first.block_name,
      society_name:   first.society_name,
      mobile_primary: first.mobile_primary,
    }));
  } else {
    console.warn('[AMS Copilot] WARNING: residents list is EMPTY for society_id =', sid);
    if (residentsRes.status === 'rejected') {
      console.error('[AMS Copilot] Residents fetch failed:', residentsRes.reason);
    }
  }

  // ── RESIDENTS — human-readable lines so the AI can partial-match names ──
  const residentLines = residentList.map((r: AR) => {
    // society_name now comes from the DB join (getAll.js was updated to include it)
    // fall back to the scope-provided name if the join column is still null
    const sn = r.society_name ?? societyName;
    return (
      `Name: ${r.full_name ?? 'N/A'} | Type: ${r.resident_type ?? 'N/A'} | ` +
      `Unit: ${r.unit_number ?? 'N/A'} | Block: ${r.block_name ?? 'N/A'} | ` +
      `Society: ${sn} | Phone: ${r.mobile_primary ?? 'N/A'} | Email: ${r.email ?? 'N/A'}`
    );
  });

  // ── COMPLAINTS ────────────────────────────────────────────────────────────
  const cb: AR = complaintsRaw?.data ?? complaintsRaw ?? {};
  const complaintsBlock = JSON.stringify({
    total_open:     cb.by_status?.open ?? cb.total_open ?? cb.open ?? 0,
    critical:       cb.critical_count  ?? cb.critical   ?? 0,
    sla_breached:   cb.sla_breached    ?? cb.sla_breach_count ?? 0,
    resolved:       cb.resolved        ?? cb.by_status?.resolved ?? 0,
    escalated:      cb.escalated       ?? 0,
    top_categories: cb.top_categories  ?? [],
    by_block:       cb.by_block        ?? [],
    recent:         ((cb.recent ?? []) as AR[]).slice(0, 5),
  }, null, 2);

  // ── FINANCE / INVOICES ────────────────────────────────────────────────────
  const overdue = invoiceList.filter(
    (i: AR) => i.status === 'OVERDUE' || i.status === 'overdue' || i.payment_status === 'overdue',
  );
  const financeBlock = JSON.stringify({
    total_invoices: invoiceList.length,
    overdue_count:  overdue.length,
    overdue_amount: overdue.reduce((s: number, i: AR) => s + Number(i.total_amount ?? i.amount ?? 0), 0),
    overdue_units:  overdue.slice(0, 20).map((i: AR) => ({
      unit:         i.unit_number   ?? '',
      resident:     i.resident_name ?? i.full_name ?? '',
      amount:       i.total_amount  ?? i.amount,
      days_overdue: i.overdue_days  ?? i.days_overdue,
    })),
  }, null, 2);

  // ── VISITORS ─────────────────────────────────────────────────────────────
  const visitorsBlock = JSON.stringify({
    total:       visitorList.length,
    checked_in:  visitorList.filter((v: AR) => v.status === 'checked_in'  || v.check_out_time == null).length,
    checked_out: visitorList.filter((v: AR) => v.status === 'checked_out').length,
    recent:      visitorList.slice(0, 10).map((v: AR) => ({
      name:    v.visitor_name ?? v.name,
      unit:    v.unit_number  ?? v.unit,
      purpose: v.purpose,
      status:  v.status,
    })),
  }, null, 2);

  // ── STAFF ─────────────────────────────────────────────────────────────────
  const staffLines = staffList.map((s: AR) =>
    `${s.full_name ?? s.name ?? 'N/A'} | ${s.role ?? s.designation ?? s.staff_type ?? 'N/A'} | ${s.mobile_primary ?? s.phone ?? s.mobile ?? 'N/A'}`,
  );

  // ── Assemble — RESIDENTS FIRST so truncation never removes them ───────────
  const header = `=== AMS LIVE DATA CONTEXT ===
Society: ${societyName} (ID: ${sid})
Fetched: ${new Date().toLocaleString('en-IN')}`;

  const section_residents  = `=== RESIDENTS (${residentList.length} total) ===\n${residentLines.join('\n')}`;
  const section_complaints = `=== COMPLAINTS SUMMARY ===\n${complaintsBlock}`;
  const section_finance    = `=== FINANCE / INVOICES ===\n${financeBlock}`;
  const section_visitors   = `=== VISITORS (${visitorList.length} total) ===\n${visitorsBlock}`;
  const section_staff      = `=== STAFF (${staffList.length} total) ===\n${staffLines.join('\n')}`;

  const MAX = 80000;

  // Core sections (residents, complaints, finance) — never truncated
  const core = `\n${header}\n\n${section_residents}\n\n${section_complaints}\n\n${section_finance}\n\n`;
  // Tail sections (visitors, staff) — sacrificed first if needed
  const tail = `${section_visitors}\n\n${section_staff}\n`;

  let raw: string;
  if (core.length + tail.length <= MAX) {
    raw = core + tail;
  } else if (core.length <= MAX) {
    const budget = MAX - core.length - 40;
    raw = core + (budget > 0 ? tail.slice(0, budget) : '') + '\n[visitors/staff omitted — context limit reached]';
  } else {
    raw = core.slice(0, MAX - 40) + '\n[context truncated]';
  }

  console.log(`[AMS Copilot] Context size: ${raw.length} chars`);
  return raw;
}
