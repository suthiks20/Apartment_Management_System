const patrolRepoFactory = require("../repository/patrol");
const CustomError = require("../../../app/errorHandler/CustomError");
function getPatrolScanLogsService(fastify) {
  return async ({ params, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "GET_SCAN_LOGS", user_id: user.user_id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const society_id = user.role === "SUPER_ADMIN" ? undefined : user.society_id;
    fastify.log.info({ module: "PATROL", operation: "GET_SCAN_LOGS_LOOKUP", session_id: params.id, lookup_society_id: society_id, logTrace });
    const patrol = await repo.findPatrolById.call(knex, { id: params.id, society_id, logTrace });
    if (!patrol) throw CustomError.create({ httpCode: 404, message: "Patrol not found", code: "NOT_FOUND" });
    const logs = await repo.findScanLogsForPatrol.call(knex, { patrol_id: params.id, logTrace });
    fastify.log.info({ module: "PATROL", operation: "GET_SCAN_LOGS_RESULT", user_id: user.user_id, patrol_id: params.id, logTrace, rows: logs.length });
    return { success: true, data: { data: logs, patrol } };
  };
}
module.exports = getPatrolScanLogsService;
