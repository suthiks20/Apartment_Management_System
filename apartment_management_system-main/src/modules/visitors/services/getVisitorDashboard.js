const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");

function getVisitorDashboardService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "GET_VISITOR_DASHBOARD", user_id: user.user_id, society_id: user.society_id, logTrace });

    // Society-wide visitor dashboard is a staff/admin overview (same stance as the
    // finance dashboard, which restricts to admin/accountant). Self-service residents
    // are scoped to their own unit and have no society-level dashboard view, so deny
    // them here rather than leak society-wide counts, recent visitors, and SOS alerts.
    if (user.resident_id) {
      throw CustomError.create({ httpCode: 403, message: "Access denied", code: "REQUEST_FORBIDDEN" });
    }

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && query.society_id ? query.society_id : user.society_id;
    const date = query.date || new Date().toISOString().slice(0, 10);

    const [counts, recent_visitors, recent_deliveries, active_alerts] = await Promise.all([
      repo.getVisitorCounts.call(knex, { society_id, date, logTrace }),
      repo.findRecentVisitors.call(knex, { society_id, limit: 5, logTrace }),
      repo.findRecentDeliveries.call(knex, { society_id, limit: 5, logTrace }),
      repo.findActiveAlerts.call(knex, { society_id, logTrace })
    ]);

    return {
      success: true,
      message: "Dashboard fetched successfully",
      data: { counts, recent_visitors, recent_deliveries, active_alerts }
    };
  };
}

module.exports = getVisitorDashboardService;
