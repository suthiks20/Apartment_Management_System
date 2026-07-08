const visitorsRepoFactory = require("../repository/visitors");

function getAllPassesService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "GET_ALL_PASSES", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && query?.society_id ? query.society_id : user.society_id;
    const page = query.page || 1;
    const pageSize = query.page_size || 10;

    const is_active = query.is_active !== undefined ? query.is_active : undefined;

    // Self-service account: force-scope to the caller's own unit/resident guest passes only.
    const unit_id = user.resident_id ? user.unit_id : query.unit_id;
    const resident_id = user.resident_id || query.resident_id;
    const block_id = user.resident_id ? undefined : query.block_id;

    const result = await repo.findAllPasses.call(knex, {
      filters: { society_id, unit_id, block_id, resident_id, is_active },
      page,
      pageSize,
      logTrace
    });

    return { success: true, message: "Visitor passes fetched successfully", ...result };
  };
}

module.exports = getAllPassesService;
