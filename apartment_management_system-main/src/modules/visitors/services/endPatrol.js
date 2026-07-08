const patrolRepoFactory = require("../repository/patrol");
const { SECURITY_PATROLS } = require("../commons/constants");
const CustomError = require("../../../app/errorHandler/CustomError");
function endPatrolService(fastify) {
  return async ({ params, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "END_PATROL", user_id: user.user_id, role: user.role, society_id: user.society_id, session_id: params.id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { id } = params;
    const society_id = user.role === "SUPER_ADMIN" ? undefined : user.society_id;
    fastify.log.info({ module: "PATROL", operation: "END_PATROL_LOOKUP", session_id: id, lookup_society_id: society_id, logTrace });

    const patrol = await repo.findPatrolById.call(knex, { id, society_id, logTrace });
    fastify.log.info({ module: "PATROL", operation: "END_PATROL_LOOKUP_RESULT", session_id: id, patrol_found: Boolean(patrol), patrol_record: patrol ? { id: patrol.id, society_id: patrol.society_id, guard_id: patrol.guard_id, status: patrol.patrol_status } : null, logTrace });

    if (!patrol) throw CustomError.create({ httpCode: 404, message: "Patrol not found", code: "NOT_FOUND" });
    if (patrol.guard_id !== user.user_id) throw CustomError.create({ httpCode: 403, message: "Not your patrol", code: "FORBIDDEN" });
    if (![SECURITY_PATROLS.STATUS.ACTIVE, SECURITY_PATROLS.STATUS.PAUSED].includes(patrol.patrol_status)) {
      throw CustomError.create({ httpCode: 409, message: "Patrol already ended", code: "CONFLICT" });
    }
    const updated = await repo.updatePatrol.call(knex, {
      id,
      society_id,
      input: {
        patrol_status: SECURITY_PATROLS.STATUS.COMPLETED,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      logTrace
    });
    fastify.log.info({ module: "PATROL", operation: "END_PATROL_RESULT", session_id: updated.id, guard_id: updated.guard_id, status: updated.patrol_status, started_at: updated.started_at, completed_at: updated.completed_at, logTrace });
    return { success: true, sessionId: updated.id, status: updated.patrol_status, data: updated };
  };
}
module.exports = endPatrolService;
