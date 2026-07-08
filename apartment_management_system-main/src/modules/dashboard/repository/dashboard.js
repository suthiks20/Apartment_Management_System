const { logQuery } = require('../../../app/commons/helpers');

function dashboardRepo(fastify) {

  /** Resident counts — total, active, owners, tenants, move-ins/outs this month */
  async function getResidentMetrics({ society_id, logTrace }) {
    const knex = this;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const query = knex('residents')
      .where({ society_id })
      .select([
        knex.raw('COUNT(*) as total'),
        knex.raw('COUNT(*) FILTER (WHERE is_active = true) as active'),
        knex.raw("COUNT(*) FILTER (WHERE resident_type = 'OWNER' AND is_active = true) as owners"),
        knex.raw("COUNT(*) FILTER (WHERE resident_type = 'TENANT' AND is_active = true) as tenants"),
        knex.raw('COUNT(*) FILTER (WHERE move_in_date >= ?) as move_ins', [startOfMonth]),
        knex.raw('COUNT(*) FILTER (WHERE move_out_date >= ?) as move_outs', [startOfMonth]),
        knex.raw('COUNT(*) FILTER (WHERE move_in_date >= ? AND move_in_date <= ?) as last_month_move_ins', [startOfLastMonth, endOfLastMonth]),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Resident Metrics', logTrace });
    return query;
  }

  /** Unit counts — total, occupied, vacant */
  async function getUnitMetrics({ society_id, logTrace }) {
    const knex = this;
    // occupancy_status values: VACANT | OWNER_OCCUPIED | RENTED
    // (legacy rows may still have TENANT_OCCUPIED — both are counted as occupied)
    const query = knex('units')
      .where({ society_id, is_active: true })
      .whereNull('deleted_at')
      .select([
        knex.raw('COUNT(*) as total'),
        knex.raw(`COUNT(*) FILTER (WHERE occupancy_status IN ('OWNER_OCCUPIED', 'TENANT_OCCUPIED', 'RENTED', 'OCCUPIED')) as occupied`),
        knex.raw(`COUNT(*) FILTER (WHERE occupancy_status = 'VACANT' OR occupancy_status IS NULL) as vacant`),
        knex.raw(`COUNT(*) FILTER (WHERE occupancy_status = 'OWNER_OCCUPIED') as owner_occupied`),
        knex.raw(`COUNT(*) FILTER (WHERE occupancy_status IN ('TENANT_OCCUPIED', 'RENTED')) as tenant_occupied`),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Unit Metrics', logTrace });
    return query;
  }

  /** Visitor counts — total, currently inside, today */
  async function getVisitorMetrics({ society_id, logTrace }) {
    const knex = this;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const query = knex('visitors')
      .where({ society_id, is_active: true })
      .select([
        knex.raw('COUNT(*) as total'),
        knex.raw("COUNT(*) FILTER (WHERE check_in_at IS NOT NULL AND check_out_at IS NULL) as active"),
        knex.raw('COUNT(*) FILTER (WHERE check_in_at >= ?) as today', [today]),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Visitor Metrics', logTrace });
    return query;
  }

  /** Complaint counts — total, open, in_progress, resolved */
  async function getComplaintMetrics({ society_id, logTrace }) {
    const knex = this;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const query = knex('complaints')
      .where({ society_id })
      .select([
        knex.raw('COUNT(*) as total'),
        knex.raw("COUNT(*) FILTER (WHERE status = 'OPEN' OR status = 'open') as open"),
        knex.raw("COUNT(*) FILTER (WHERE status = 'IN_PROGRESS' OR status = 'in_progress') as in_progress"),
        knex.raw("COUNT(*) FILTER (WHERE status = 'RESOLVED' OR status = 'resolved') as resolved"),
        knex.raw('COUNT(*) FILTER (WHERE created_at >= ?) as this_month', [startOfMonth]),
        knex.raw('COUNT(*) FILTER (WHERE created_at >= ? AND created_at <= ?) as last_month', [startOfLastMonth, endOfLastMonth]),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Complaint Metrics', logTrace });
    return query;
  }

  /** Financial metrics — monthly collection, pending, overdue */
  async function getFinancialMetrics({ society_id, logTrace }) {
    const knex = this;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const hasInvoices = await knex.schema.hasTable('invoices');
    if (!hasInvoices) {
      return { monthly_collection: 0, pending_payments: 0, overdue_amount: 0, last_month_collection: 0 };
    }

    const query = knex('invoices')
      .where({ society_id, is_active: true })
      .select([
        knex.raw('COALESCE(SUM(paid_amount) FILTER (WHERE created_at >= ?), 0) as monthly_collection', [startOfMonth]),
        knex.raw("COALESCE(SUM(total_amount - paid_amount) FILTER (WHERE status = 'PENDING'), 0) as pending_payments"),
        knex.raw("COALESCE(SUM(total_amount - paid_amount) FILTER (WHERE status = 'OVERDUE'), 0) as overdue_amount"),
        knex.raw('COALESCE(SUM(paid_amount) FILTER (WHERE created_at >= ? AND created_at <= ?), 0) as last_month_collection', [startOfLastMonth, endOfLastMonth]),
        knex.raw("COALESCE(SUM(total_amount) FILTER (WHERE status != 'CANCELLED'), 0) as total_billed"),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Financial Metrics', logTrace });
    return query;
  }

  /** Staff counts — total, active */
  async function getStaffMetrics({ society_id, logTrace }) {
    const knex = this;
    const query = knex('staff')
      .where({ society_id })
      .select([
        knex.raw('COUNT(*) as total'),
        knex.raw('COUNT(*) FILTER (WHERE is_active = true) as active'),
        knex.raw('COUNT(*) FILTER (WHERE is_active = false) as on_leave'),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Staff Metrics', logTrace });
    return query;
  }

  /** Asset counts — total, operational, maintenance, retired */
  async function getAssetMetrics({ society_id, logTrace }) {
    const knex = this;
    const query = knex('assets')
      .where({ society_id })
      .select([
        knex.raw('COUNT(*) as total'),
        knex.raw("COUNT(*) FILTER (WHERE status = 'operational') as operational"),
        knex.raw("COUNT(*) FILTER (WHERE status = 'under_maintenance') as maintenance"),
        knex.raw("COUNT(*) FILTER (WHERE status = 'retired') as retired"),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Asset Metrics', logTrace });
    return query;
  }

  /** Meeting counts — upcoming, this month, completed */
  async function getMeetingMetrics({ society_id, logTrace }) {
    const knex = this;
    const hasMeetings = await knex.schema.hasTable('meetings');
    if (!hasMeetings) return { upcoming: 0, this_month: 0, completed: 0 };

    const cols = await knex('meetings').columnInfo().catch(() => ({}));
    const dateCol = cols.scheduled_at ? 'scheduled_at' : cols.meeting_date ? 'meeting_date' : cols.date ? 'date' : null;
    if (!dateCol) return { upcoming: 0, this_month: 0, completed: 0 };

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const query = knex('meetings')
      .where({ society_id })
      .select([
        knex.raw(`COUNT(*) FILTER (WHERE ${dateCol} > ? AND status = 'scheduled') as upcoming`, [now]),
        knex.raw(`COUNT(*) FILTER (WHERE ${dateCol} >= ? AND ${dateCol} <= ?) as this_month`, [startOfMonth, endOfMonth]),
        knex.raw("COUNT(*) FILTER (WHERE status = 'completed') as completed"),
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Dashboard Meeting Metrics', logTrace });
    return query;
  }

  return {
    getResidentMetrics,
    getUnitMetrics,
    getVisitorMetrics,
    getComplaintMetrics,
    getFinancialMetrics,
    getStaffMetrics,
    getAssetMetrics,
    getMeetingMetrics,
  };
}

module.exports = dashboardRepo;