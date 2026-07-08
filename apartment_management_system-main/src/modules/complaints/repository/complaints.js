const { logQuery } = require('../../../app/commons/helpers');
const {
  COMPLAINT_CATEGORIES,
  COMPLAINTS,
  COMPLAINT_MEDIA
} = require('../commons/constants');

function complaintsRepo(fastify) {

  // ── COMPLAINT CATEGORIES ────────────────────────────────────────────────

  async function createCategory({ input, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINT_CATEGORIES.NAME).returning('*').insert(input);
    logQuery({ logger: fastify.log, query, context: 'Create Complaint Category', logTrace });
    const result = await query;
    return result[0];
  }

  async function findAllCategories({ societyId, includeInactive = false, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINT_CATEGORIES.NAME)
      .where({ [COMPLAINT_CATEGORIES.COLUMNS.SOCIETY_ID]: societyId })
      .modify(qb => {
        if (!includeInactive) {
          qb.where(function () {
            this.where(`${COMPLAINT_CATEGORIES.COLUMNS.IS_ACTIVE}`, true)
                .orWhereNull(`${COMPLAINT_CATEGORIES.COLUMNS.IS_ACTIVE}`);
          });
        }
      })
      .orderBy(COMPLAINT_CATEGORIES.COLUMNS.CATEGORY_NAME, 'asc');
    logQuery({ logger: fastify.log, query, context: 'Find All Complaint Categories', logTrace });
    return query;
  }

  async function findCategoryById({ id, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINT_CATEGORIES.NAME)
      .where({ [COMPLAINT_CATEGORIES.COLUMNS.ID]: id })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Category By Id', logTrace });
    return query;
  }

  async function updateCategoryById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINT_CATEGORIES.NAME)
      .where({ [COMPLAINT_CATEGORIES.COLUMNS.ID]: id })
      .returning('*')
      .update({ ...input, [COMPLAINT_CATEGORIES.COLUMNS.UPDATED_AT]: new Date().toISOString() });
    logQuery({ logger: fastify.log, query, context: 'Update Category By Id', logTrace });
    const result = await query;
    return result[0];
  }

  // ── COMPLAINTS ───────────────────────────────────────────────────────────

  async function createComplaint({ input, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME).returning('*').insert(input);
    logQuery({ logger: fastify.log, query, context: 'Create Complaint', logTrace });
    const result = await query;
    return result[0];
  }

  async function countComplaintsByYear({ societyId, year, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME)
      .where({ [COMPLAINTS.COLUMNS.SOCIETY_ID]: societyId })
      .whereRaw(`EXTRACT(YEAR FROM ${COMPLAINTS.COLUMNS.CREATED_AT}) = ?`, [year])
      .count(`${COMPLAINTS.COLUMNS.ID} as total`)
      .first();
    logQuery({ logger: fastify.log, query, context: 'Count Complaints By Year', logTrace });
    return query;
  }

  async function findAllComplaints({ societyId, filters = {}, page = 1, pageSize = 10, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME)
      .leftJoin(
        COMPLAINT_CATEGORIES.NAME,
        `${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CAT_ID}`,
        `${COMPLAINT_CATEGORIES.NAME}.${COMPLAINT_CATEGORIES.COLUMNS.ID}`
      )
      .leftJoin('units', `${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.UNIT_ID}`, 'units.unit_id')
      .leftJoin('blocks as b', 'units.block_id', 'b.block_id')
      .leftJoin('staff as s', `${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.ASSIGNED_TO}`, 's.id')
      .select(
        `${COMPLAINTS.NAME}.id`,
        `${COMPLAINTS.NAME}.society_id`,
        `${COMPLAINTS.NAME}.unit_id`,
        `${COMPLAINTS.NAME}.raised_by`,
        `${COMPLAINTS.NAME}.cat_id`,
        `${COMPLAINTS.NAME}.ticket_number`,
        `${COMPLAINTS.NAME}.title`,
        `${COMPLAINTS.NAME}.description`,
        `${COMPLAINTS.NAME}.priority`,
        `${COMPLAINTS.NAME}.status`,
        `${COMPLAINTS.NAME}.assigned_to`,
        `${COMPLAINTS.NAME}.assigned_at`,
        `${COMPLAINTS.NAME}.resolved_at`,
        `${COMPLAINTS.NAME}.sla_breach`,
        `${COMPLAINTS.NAME}.sla_hours`,
        `${COMPLAINTS.NAME}.escalation_count`,
        `${COMPLAINTS.NAME}.created_at`,
        `${COMPLAINTS.NAME}.updated_at`,
        knex.raw(`COALESCE(${COMPLAINT_CATEGORIES.NAME}.${COMPLAINT_CATEGORIES.COLUMNS.CATEGORY_NAME}, 'Uncategorized') as category_name`),
        knex.raw('units.unit_number'),
        knex.raw(`FLOOR(EXTRACT(EPOCH FROM (NOW() - ${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CREATED_AT}))/86400)::int as days_open`),
        knex.raw(`COALESCE(s.name, 'Unassigned') AS assigned_to_name`),
        knex.raw(`UPPER(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.STATUS}) AS status`),
        knex.raw(`UPPER(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.PRIORITY}) AS priority`),
        knex.raw(`
          CASE
            WHEN ${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CREATED_AT} IS NOT NULL AND ${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.SLA_HOURS} IS NOT NULL
            THEN ${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CREATED_AT} + (CAST(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.SLA_HOURS} AS text) || ' hours')::interval
            ELSE NULL
          END AS sla_due
        `)
      )
      .where(function() {
        if (societyId) this.where(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.SOCIETY_ID}`, societyId);
        this.where(function() {
          this.where(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.IS_ACTIVE}`, true)
              .orWhereNull(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.IS_ACTIVE}`);
        });
      })
      .modify(qb => {
        if (filters.status)   qb.whereRaw(`LOWER(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.STATUS}) = ?`, [filters.status.toLowerCase()]);
        if (filters.priority) qb.whereRaw(`LOWER(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.PRIORITY}) = ?`, [filters.priority.toLowerCase()]);
        if (filters.complaint_type) qb.whereRaw(`LOWER(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.COMPLAINT_TYPE}) = ?`, [filters.complaint_type.toLowerCase()]);
        if (filters.cat_id)                   qb.where({ [`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CAT_ID}`]: filters.cat_id });
        if (filters.sla_breach === 'true' || filters.sla_breach === true) qb.where(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.SLA_BREACH}`, true);
        if (filters.escalated === 'true' || filters.escalated === true) {
          qb.whereRaw(`
            ${COMPLAINTS.NAME}.created_at + (
              COALESCE(${COMPLAINT_CATEGORIES.NAME}.${COMPLAINT_CATEGORIES.COLUMNS.ESCALATION_HOURS}, 72) || ' hours'
            )::interval < NOW()
          `);
          qb.whereRaw(`LOWER(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.STATUS}) NOT IN ('resolved','closed')`);
        }
        if (filters.unit_id)                  qb.where({ [`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.UNIT_ID}`]: filters.unit_id });
        if (filters.resident_id)              qb.where({ [`${COMPLAINTS.NAME}.raised_by`]: filters.resident_id });
        if (filters.assigned_to)              qb.where({ [`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.ASSIGNED_TO}`]: filters.assigned_to });
        if (filters.assigned !== undefined) {
          if (filters.assigned === 'true' || filters.assigned === true) {
            qb.whereNotNull(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.ASSIGNED_TO}`);
          } else if (filters.assigned === 'false' || filters.assigned === false) {
            qb.whereNull(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.ASSIGNED_TO}`);
          }
        }
        if (filters.unit_number) {
          qb.whereRaw(`LOWER(units.unit_number) LIKE ?`, [`%${filters.unit_number.toLowerCase()}%`]);
        }
        if (filters.search) {
          qb.where(function() {
            this.whereRaw(`LOWER(${COMPLAINTS.NAME}.title) LIKE ?`, [`%${filters.search.toLowerCase()}%`])
                .orWhereRaw(`LOWER(${COMPLAINTS.NAME}.ticket_number) LIKE ?`, [`%${filters.search.toLowerCase()}%`])
                .orWhereRaw(`LOWER(${COMPLAINT_CATEGORIES.NAME}.category_name) LIKE ?`, [`%${filters.search.toLowerCase()}%`]);
          });
        }
        if (filters.created_date) {
          qb.whereRaw(
            `DATE(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CREATED_AT}) = ?`,
            [filters.created_date]
          );
        }
        if (filters.block_name) {
          qb.where('b.block_name', filters.block_name);
        }
        if (filters.floor) {
          qb.whereRaw(`CAST(units.floor_number AS text) = ?`, [filters.floor]);
        }
      })
      .orderBy(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CREATED_AT}`, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find All Complaints', logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findComplaintById({ id, logTrace }) {
    const knex = this;
    const query = knex('complaints as c')
      .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
      .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
      .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
      .leftJoin('residents as r', 'c.raised_by', 'r.resident_id')
      .leftJoin('staff as s', 'c.assigned_to', 's.id')
      .where('c.id', id)
      .where(function () {
        this.where('c.is_active', true).orWhereNull('c.is_active');
      })
      .select([
        'c.id', 'c.society_id', 'c.unit_id', 'c.raised_by', 'c.cat_id',
        'c.ticket_number', 'c.title', 'c.description', 'c.priority', 'c.status',
        'c.assigned_to', 'c.assigned_at', 'c.resolved_at', 'c.resolution_notes',
        'c.resident_rating', 'c.resident_feedback',
        'c.sla_breach', 'c.sla_hours', 'c.escalation_count',
        'c.created_at', 'c.updated_at',
        'u.unit_number',
        'b.block_name',
        'cc.category_name',
        'cc.sla_hours as cat_sla_hours',
        'cc.escalation_hours',
        knex.raw(`COALESCE(NULLIF(r.full_name, ''), 'Unknown') AS raised_by_name`),
        knex.raw(`r.mobile_primary AS raised_by_mobile`),
        knex.raw(`r.email AS raised_by_email`),
        knex.raw(`COALESCE(s.name, 'Unassigned') AS assigned_to_name`),
        knex.raw(`s.role AS staff_role`),
        knex.raw(`s.mobile AS staff_mobile`),
        knex.raw(`UPPER(c.status) AS status`),
        knex.raw(`UPPER(c.priority) AS priority`),
        knex.raw(`
          CASE
            WHEN c.created_at IS NOT NULL AND c.sla_hours IS NOT NULL
            THEN c.created_at + (CAST(c.sla_hours AS text) || ' hours')::interval
            ELSE NULL
          END AS sla_due
        `)
      ])
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Complaint By Id', logTrace });
    return query;
  }

  async function updateComplaintById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME)
      .where({ [COMPLAINTS.COLUMNS.ID]: id })
      .returning('*')
      .update({ ...input, [COMPLAINTS.COLUMNS.UPDATED_AT]: new Date().toISOString() });
    logQuery({ logger: fastify.log, query, context: 'Update Complaint By Id', logTrace });
    const result = await query;
    return result[0];
  }

  // ── DASHBOARD QUERIES ────────────────────────────────────────────────────

  async function countByStatus({ societyId, logTrace } = {}) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME)
      .where(function() {
        if (societyId) this.where(COMPLAINTS.COLUMNS.SOCIETY_ID, societyId);
        this.where(function() {
          this.where(COMPLAINTS.COLUMNS.IS_ACTIVE, true).orWhereNull(COMPLAINTS.COLUMNS.IS_ACTIVE);
        });
      })
      .select(knex.raw(`LOWER(${COMPLAINTS.COLUMNS.STATUS}) as status`))
      .count(`${COMPLAINTS.COLUMNS.ID} as count`)
      .groupByRaw(`LOWER(${COMPLAINTS.COLUMNS.STATUS})`);
    logQuery({ logger: fastify.log, query, context: 'Count By Status', logTrace });
    return query;
  }

  async function countSlaBreaches({ societyId, logTrace } = {}) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME)
      .where(function() {
        if (societyId) this.where(COMPLAINTS.COLUMNS.SOCIETY_ID, societyId);
        this.where(COMPLAINTS.COLUMNS.SLA_BREACH, true);
        this.where(function() {
          this.where(COMPLAINTS.COLUMNS.IS_ACTIVE, true).orWhereNull(COMPLAINTS.COLUMNS.IS_ACTIVE);
        });
      })
      .count(`${COMPLAINTS.COLUMNS.ID} as total`)
      .first();
    logQuery({ logger: fastify.log, query, context: 'Count SLA Breaches', logTrace });
    return query;
  }

  async function topCategoriesByVolume({ societyId, limit = 5, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME)
      .leftJoin(
        COMPLAINT_CATEGORIES.NAME,
        `${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.CAT_ID}`,
        `${COMPLAINT_CATEGORIES.NAME}.${COMPLAINT_CATEGORIES.COLUMNS.ID}`
      )
      .where(function() {
        if (societyId) this.where(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.SOCIETY_ID}`, societyId);
        this.where(function() {
          this.where(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.IS_ACTIVE}`, true)
              .orWhereNull(`${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.IS_ACTIVE}`);
        });
      })
      .select(
        knex.raw(`COALESCE(${COMPLAINT_CATEGORIES.NAME}.${COMPLAINT_CATEGORIES.COLUMNS.CATEGORY_NAME}, 'Uncategorized') as category_name`),
        knex.raw(`COUNT(${COMPLAINTS.NAME}.${COMPLAINTS.COLUMNS.ID}) as count`)
      )
      .groupBy(knex.raw(`COALESCE(${COMPLAINT_CATEGORIES.NAME}.${COMPLAINT_CATEGORIES.COLUMNS.CATEGORY_NAME}, 'Uncategorized')`))
      .orderBy('count', 'desc')
      .limit(limit);
    logQuery({ logger: fastify.log, query, context: 'Top Categories By Volume', logTrace });
    return query;
  }

  async function avgResolutionHours({ societyId, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINTS.NAME)
      .where(function () {
        if (societyId) this.where(COMPLAINTS.COLUMNS.SOCIETY_ID, societyId);
        this.where(COMPLAINTS.COLUMNS.STATUS, COMPLAINTS.STATUS.RESOLVED);
        this.where(function () {
          this.where(COMPLAINTS.COLUMNS.IS_ACTIVE, true).orWhereNull(COMPLAINTS.COLUMNS.IS_ACTIVE);
        });
      })
      .whereNotNull(COMPLAINTS.COLUMNS.RESOLVED_AT)
      .select(
        knex.raw(
          `AVG(EXTRACT(EPOCH FROM (${COMPLAINTS.COLUMNS.RESOLVED_AT} - ${COMPLAINTS.COLUMNS.CREATED_AT}))/3600) as avg_hours`
        )
      )
      .first();
    logQuery({ logger: fastify.log, query, context: 'Avg Resolution Hours', logTrace });
    return query;
  }

  // ── COMPLAINT MEDIA ──────────────────────────────────────────────────────

  async function countMediaByComplaintId({ complaintId, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINT_MEDIA.NAME)
      .where({ [COMPLAINT_MEDIA.COLUMNS.COMPLAINT_ID]: complaintId })
      .count(`${COMPLAINT_MEDIA.COLUMNS.ID} as total`)
      .first();
    logQuery({ logger: fastify.log, query, context: 'Count Media By Complaint', logTrace });
    return query;
  }

  async function createMedia({ input, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINT_MEDIA.NAME).returning('*').insert(input);
    logQuery({ logger: fastify.log, query, context: 'Create Complaint Media', logTrace });
    const result = await query;
    return result[0];
  }

  async function findMediaByComplaintId({ complaintId, logTrace }) {
    const knex = this;
    const query = knex(COMPLAINT_MEDIA.NAME)
      .where({ [COMPLAINT_MEDIA.COLUMNS.COMPLAINT_ID]: complaintId })
      .orderBy(COMPLAINT_MEDIA.COLUMNS.UPLOADED_AT, 'asc');
    logQuery({ logger: fastify.log, query, context: 'Find Media By Complaint', logTrace });
    return query;
  }

  return {
    // Categories
    createCategory,
    findAllCategories,
    findCategoryById,
    updateCategoryById,
    // Complaints
    createComplaint,
    countComplaintsByYear,
    findAllComplaints,
    findComplaintById,
    updateComplaintById,
    // Dashboard
    countByStatus,
    countSlaBreaches,
    topCategoriesByVolume,
    avgResolutionHours,
    // Media
    countMediaByComplaintId,
    createMedia,
    findMediaByComplaintId
  };
}

module.exports = complaintsRepo;
