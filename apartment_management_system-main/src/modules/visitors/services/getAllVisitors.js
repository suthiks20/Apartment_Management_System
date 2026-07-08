const visitorsRepoFactory = require("../repository/visitors");

function getAllVisitorsService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "GET_ALL_VISITORS", user_id: user.user_id, society_id: user.society_id, logTrace });


    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && query.society_id ? query.society_id : user.society_id;
    const page = query.page || 1;
    const pageSize = query.page_size || 10;

    // Self-service account: force-scope to the caller's own unit's visitor records only.
    const unit_id = user.resident_id ? user.unit_id : query.unit_id;

    const result = await repo.findAllVisitors.call(knex, {
      filters: {
        society_id,
        unit_id,
        block_id: user.resident_id ? undefined : query.block_id,
        status: query.status,
        visitor_type: query.visitor_type,
        visitor_name: query.visitor_name,
        date_from: query.date_from,
        date_to: query.date_to
      },
      page,
      pageSize,
      logTrace
    });

    // Envelope: {success, message, data:[...], meta:{pagination}} — flat, matches the
    // route's response schema. `result` already has {data, meta} from the paginator.
    return { success: true, message: "Visitors fetched successfully", ...result };
  };
}

module.exports = getAllVisitorsService;
