const visitorsRepoFactory = require("../repository/visitors");

function getAllDeliveriesService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "GET_ALL_DELIVERIES", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && query?.society_id ? Number(query.society_id) : user.society_id;
    const page = query?.page ? Number(query.page) : 1;
    const pageSize = query?.page_size ? Number(query.page_size) : 10;

    // Self-service account: force-scope to the caller's own unit's deliveries only.
    const unit_id = user.resident_id ? user.unit_id : query.unit_id;
    const resident_id = user.resident_id || undefined;
    const block_id = user.resident_id ? undefined : query.block_id;

    const result = await repo.findAllDeliveries.call(knex, {
      filters: {
        society_id,
        unit_id,
        block_id,
        resident_id,
        status: query.status,
        delivery_type: query.delivery_type,
        date_from: query.date_from,
        date_to: query.date_to
      },
      page,
      pageSize,
      logTrace
    });

    return { success: true, message: "Delivery entries fetched successfully", ...result };
  };
}

module.exports = getAllDeliveriesService;
