const patrolRepoFactory = require("../repository/patrol");
function getAllQrPointsService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "GET_ALL_QR_POINTS", user_id: user.user_id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { block_name, is_active, search, page = 1, page_size = 20 } = query;
    const society_id = user.role === "SUPER_ADMIN" && query?.society_id ? Number(query.society_id) : user.society_id;
    const result = await repo.findAllQrPoints.call(knex, {
      society_id, block_name,
      is_active: is_active !== undefined ? is_active === "true" : undefined,
      search,
      page: parseInt(page, 10),
      pageSize: parseInt(page_size, 10),
      logTrace
    });
    fastify.log.info({ module: "PATROL", operation: "GET_ALL_QR_POINTS_RESULT", user_id: user.user_id, society_id, logTrace, count: result?.data?.length ?? 0, total: result?.pagination?.total ?? 0 });
    return { success: true, data: result };
  };
}
module.exports = getAllQrPointsService;
