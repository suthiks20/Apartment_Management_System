const patrolRepoFactory = require("../repository/patrol");
const CustomError = require("../../../app/errorHandler/CustomError");

function getPatrolSessionService(fastify) {
  return async ({ params, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "GET_PATROL_SESSION", user_id: user.user_id, role: user.role, society_id: user.society_id, session_id: params.id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const society_id = user.role === "SUPER_ADMIN" ? undefined : user.society_id;

    const patrol = await repo.findPatrolById.call(knex, { id: params.id, society_id, logTrace });
    fastify.log.info({ module: "PATROL", operation: "GET_PATROL_SESSION_RESULT", session_id: params.id, patrol_found: Boolean(patrol), patrol_record: patrol ? { id: patrol.id, society_id: patrol.society_id, guard_id: patrol.guard_id, status: patrol.patrol_status } : null, logTrace });
    if (!patrol) throw CustomError.create({ httpCode: 404, message: "Patrol not found", code: "NOT_FOUND" });

    return { success: true, data: patrol };
  };
}

module.exports = getPatrolSessionService;
