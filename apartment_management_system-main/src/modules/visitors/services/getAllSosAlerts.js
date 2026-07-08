const visitorsRepoFactory = require("../repository/visitors");

function getAllSosAlertsService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "GET_ALL_SOS_ALERTS", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && query.society_id
      ? query.society_id
      : user.society_id;
    const page = query.page || 1;
    const pageSize = query.page_size || 10;

    // Self-service account: SOS alerts are safety-sensitive — force-scope to the
    // caller's own unit/resident only, never the whole society's alert feed.
    const unit_id = user.resident_id ? user.unit_id : query.unit_id;
    const resident_id = user.resident_id || undefined;
    const block_id = user.resident_id ? undefined : query.block_id;

    const result = await repo.findAllSosAlerts.call(knex, {
      filters: {
        society_id,
        unit_id,
        block_id,
        resident_id,
        status: query.status,
        alert_type: query.alert_type
      },
      page,
      pageSize,
      logTrace
    });

    return { success: true, message: "SOS alerts fetched successfully", ...result };
  };
}

module.exports = getAllSosAlertsService;
