const visitorsRepoFactory = require("../repository/visitors");

function getAllInvitesService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "GET_ALL_INVITES", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && query.society_id
      ? query.society_id
      : user.society_id;
    const page = query.page || 1;
    const pageSize = query.page_size || 10;

    // Self-service account: force-scope to the caller's own unit/resident invites only.
    const unit_id = user.resident_id ? user.unit_id : query.unit_id;
    const resident_id = user.resident_id || query.resident_id;
    const block_id = user.resident_id ? undefined : query.block_id;

    const result = await repo.findAllInvites.call(knex, {
      filters: {
        society_id,
        unit_id,
        block_id,
        resident_id,
        status: query.status,
        expected_date: query.expected_date
      },
      page,
      pageSize,
      logTrace
    });

    return { success: true, message: "Visitor invites fetched successfully", ...result };
  };
}

module.exports = getAllInvitesService;
