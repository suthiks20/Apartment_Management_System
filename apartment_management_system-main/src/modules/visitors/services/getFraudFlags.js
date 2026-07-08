const patrolRepoFactory = require("../repository/patrol");
function getFraudFlagsService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "GET_FRAUD_FLAGS", user_id: user.user_id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { is_reviewed, page = 1, page_size = 20 } = query;
    const society_id = user.role === "SUPER_ADMIN" && query?.society_id ? Number(query.society_id) : user.society_id;
    const result = await repo.findFraudFlags.call(knex, {
      society_id,
      is_reviewed: is_reviewed !== undefined ? is_reviewed === "true" : undefined,
      page: parseInt(page, 10), pageSize: parseInt(page_size, 10), logTrace
    });
    fastify.log.info({ module: "PATROL", operation: "GET_FRAUD_FLAGS_RESULT", user_id: user.user_id, society_id, logTrace, count: result?.data?.length ?? 0, page: result?.pagination?.currentPage ?? page, pageSize: result?.pagination?.perPage ?? page_size });
    return { success: true, data: result };
  };
}
module.exports = getFraudFlagsService;
