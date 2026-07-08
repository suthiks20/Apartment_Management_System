const patrolRepoFactory = require("../repository/patrol");
const CustomError = require("../../../app/errorHandler/CustomError");
function getActivePatrolService(fastify) {
  return async ({ query, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "GET_ACTIVE_PATROL", user_id: user.user_id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const society_id = user.role === "SUPER_ADMIN" && query?.society_id ? query.society_id : user?.society_id;
    if (!society_id) {
      throw CustomError.create({ httpCode: 400, message: "Please select a society to check active patrol status.", code: "BAD_REQUEST" });
    }

    const activePatrol = await repo.findActivePatrolByGuard.call(knex, { guard_id: user.user_id, society_id, logTrace });
    return { success: true, data: activePatrol || null };
  };
}
module.exports = getActivePatrolService;
