const getDashboardService = require('../../complaints/services/getDashboard');
const listComplaintsService = require('../../complaints/services/listComplaints');
const getComplaintByIdService = require('../../complaints/services/getComplaintById');
const createComplaintService = require('../../complaints/services/createComplaint');
const authRepo = require('../../auth/repository/auth');
const { aggregate } = require('../common/helpers');

/**
 * Mobile Complaints Analytics - pure aggregation layer.
 * Reuses complaints/services/getDashboard.js (counts, SLA, categories, avg
 * resolution time) and complaints/services/listComplaints.js (recent logs).
 * The resolution rate is simple arithmetic over fields getDashboard already
 * returns - no new SQL.
 */
function mobileComplaintsAnalyticsService(fastify) {
  const getDashboard = getDashboardService(fastify);
  const listComplaints = listComplaintsService(fastify);

  return async ({ query, user, logTrace }) => {
    const { stats, recent } = await aggregate(
      {
        stats: () => getDashboard({ query, user, logTrace }),
        recent: () => listComplaints({
          query: { ...query, page: 1, page_size: 5 },
          user,
          logTrace,
        }),
      },
      { logger: fastify.log, logTrace },
    );

    const resolvedCount = stats?.by_status?.RESOLVED ?? 0;
    const closedCount = stats?.by_status?.CLOSED ?? 0;
    const totalComplaints = stats?.total_complaints ?? 0;
    const resolutionRate = totalComplaints > 0
      ? Math.round(((resolvedCount + closedCount) / totalComplaints) * 100)
      : 0;

    return {
      summary: {
        total: totalComplaints,
        open: stats?.by_status?.OPEN ?? 0,
        critical: stats?.critical_count ?? 0,
        resolved: resolvedCount,
        resolution_rate_pct: resolutionRate,
        avg_resolution_hours: stats?.avg_resolution_hours ?? null,
      },
      sla: {
        breach_count: stats?.sla_breach_count ?? 0,
        breach_rate: stats?.sla_breach_rate ?? '0%',
        escalated_count: stats?.escalated_count ?? 0,
      },
      category_breakdown: stats?.top_categories ?? [],
      recent_logs: recent?.data ?? recent ?? [],
    };
  };
}

/**
 * Mobile Complaint Tracker (list) + detail + create - thin wrappers reusing
 * complaints/services/listComplaints.js, getComplaintById.js and createComplaint.js
 * verbatim. No repository/business logic duplicated.
 */
function mobileComplaintsCrudService(fastify) {
  const listComplaints = listComplaintsService(fastify);
  const getComplaintById = getComplaintByIdService(fastify);
  const createComplaint = createComplaintService(fastify);
  const { findUserById } = authRepo(fastify);

  async function listMyComplaints({ query, user, society_id, logTrace }) {
    return listComplaints({ query: { ...query, society_id }, user, logTrace });
  }

  async function getComplaint({ id, logTrace }) {
    return getComplaintById({ params: { id }, logTrace });
  }

  async function createMyComplaint({ body, user, society_id, logTrace }) {
    const knex = await fastify.knex;
    const authUser = await findUserById.call(knex, { id: user.user_id, logTrace });

    return createComplaint({
      body: {
        society_id,
        unit_id: body.unit_id,
        raised_by: authUser?.resident_id ?? body.raised_by ?? null,
        cat_id: body.cat_id,
        title: body.title,
        description: body.description,
        priority: body.priority,
        complaint_type: body.complaint_type,
        image_url: body.image_url,
      },
      logTrace,
    });
  }

  return { listMyComplaints, getComplaint, createMyComplaint };
}

module.exports = mobileComplaintsAnalyticsService;
module.exports.mobileComplaintsCrudService = mobileComplaintsCrudService;
